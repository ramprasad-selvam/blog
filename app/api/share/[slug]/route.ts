import { sql } from '@vercel/postgres';
import { NextRequest, NextResponse } from 'next/server';

function normalizeSlug(value: string) {
  try {
    return decodeURIComponent(value).trim().slice(0, 100);
  } catch {
    return value.trim().slice(0, 100);
  }
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug: rawSlug } = await context.params;
    const slug = normalizeSlug(rawSlug);

    if (!slug) {
      return NextResponse.json({ error: 'Slug is required' }, { status: 400 });
    }

    const { rows } = await sql`
      INSERT INTO shared_notes (slug, content)
      VALUES (${slug}, '')
      ON CONFLICT (slug) DO NOTHING
      RETURNING slug, content, updated_at
    `;

    if (rows[0]) {
      return NextResponse.json({ slug, content: rows[0].content, updatedAt: rows[0].updated_at });
    }

    const existing = await sql`
      SELECT slug, content, updated_at
      FROM shared_notes
      WHERE slug = ${slug}
    `;

    const note = existing.rows[0];
    return NextResponse.json({ slug, content: note?.content ?? '', updatedAt: note?.updated_at ?? null });
  } catch (error) {
    console.error('[SHARED_NOTES_GET_ERROR]', error);
    return NextResponse.json({ error: 'Failed to load shared note' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug: rawSlug } = await context.params;
    const slug = normalizeSlug(rawSlug);

    if (!slug) {
      return NextResponse.json({ error: 'Slug is required' }, { status: 400 });
    }

    const body = await request.json();
    if (typeof body.content !== 'string') {
      return NextResponse.json({ error: 'Content must be text' }, { status: 400 });
    }

    const { rows } = await sql`
      INSERT INTO shared_notes (slug, content, updated_at)
      VALUES (${slug}, ${body.content}, NOW())
      ON CONFLICT (slug)
      DO UPDATE SET content = EXCLUDED.content, updated_at = NOW()
      RETURNING slug, content, updated_at
    `;

    return NextResponse.json({ slug: rows[0].slug, content: rows[0].content, updatedAt: rows[0].updated_at });
  } catch (error) {
    console.error('[SHARED_NOTES_PUT_ERROR]', error);
    return NextResponse.json({ error: 'Failed to save shared note' }, { status: 500 });
  }
}
