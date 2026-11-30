import { NextResponse } from 'next/server';
import { sql } from '@vercel/postgres';
import { unstable_cache } from 'next/cache';

const getCachedMetals = unstable_cache(
  async () => {
    const { rows } = await sql`
      SELECT date, gold_24k, gold_22k, platinum, silver
      FROM precious_metals
      ORDER BY date ASC
    `;
    return rows;
  },
  ['precious-metals-query'],
  { tags: ['precious-metals-data'] }
);

export async function GET() {
  try {
    const cachedRows = await getCachedMetals();

    const data = cachedRows.map((row) => ({
      ...row,
      date: new Date(row.date).toLocaleDateString('en-IN', {
        month: 'short',
        day: 'numeric',
        timeZone: 'Asia/Kolkata',
      }),
    }));

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('Failed to fetch precious metals:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to load precious metals data' },
      { status: 500 }
    );
  }
}