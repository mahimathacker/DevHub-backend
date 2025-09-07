import { describe, it, expect } from 'vitest';
import { db } from '../../database';
import { schema } from '../../database/schema';
import { sql, eq, desc, asc } from 'drizzle-orm';

describe('Hackathon Integration Tests', () => {
    describe('Search and Filter Queries', () => {
        it('should fetch hackathons with pagination', async () => {
            const limit = 10;
            const hackathons = await db
                .select()
                .from(schema.hackathonBlockchain)
                .orderBy(desc(schema.hackathonBlockchain.id))
                .limit(limit);

            expect(hackathons).toBeDefined();
            expect(hackathons.length).toBeLessThanOrEqual(limit);
        });

        it('should search hackathons by keyword', async () => {
            const keyword = 'web3';
            const hackathons = await db
                .select()
                .from(schema.hackathonBlockchain)
                .where(sql`(
                    ${schema.hackathonBlockchain.title} ILIKE ${'%' + keyword + '%'} OR
                    ${schema.hackathonBlockchain.description} ILIKE ${'%' + keyword + '%'} OR
                    ${schema.hackathonBlockchain.organizer_name} ILIKE ${'%' + keyword + '%'} 
                )`);

            expect(hackathons.length).toBeGreaterThan(0);
        });

        it('should filter active hackathons', async () => {
            const currentDate = new Date().toISOString();
            const hackathons = await db
                .select()
                .from(schema.hackathonBlockchain)
                .where(sql`${schema.hackathonBlockchain.end_date} >= ${currentDate}::timestamptz`);

            expect(hackathons.length).toBeGreaterThan(0);
        });
    });

    describe('Sorting Functionality', () => {
        it('should sort by prize amount high to low', async () => {
            const hackathons = await db
                .select()
                .from(schema.hackathonBlockchain)
                .orderBy(sql`${schema.hackathonBlockchain.total_prize} IS NULL ASC, ${schema.hackathonBlockchain.total_prize} DESC NULLS LAST`)
                .limit(10);

            const prizes = hackathons
                .map(h => h.total_prize)
                .filter(prize => prize !== null);

            expect(prizes).toEqual([...prizes].sort((a, b) => b - a));
        });

        it('should sort by date', async () => {
            const hackathons = await db
                .select()
                .from(schema.hackathonBlockchain)
                .orderBy(asc(schema.hackathonBlockchain.start_date))
                .limit(10);

            const dates = hackathons.map(h => new Date(h.start_date).getTime());
            expect(dates).toEqual([...dates].sort((a, b) => a - b));
        });
    });

    describe('Category and Status Filters', () => {
        it('should filter by category', async () => {
            const categoryId = 1;
            const hackathons = await db
                .select()
                .from(schema.hackathonBlockchain)
                .where(eq(schema.hackathonBlockchain.category_id, categoryId));

            expect(hackathons.every(h => h.category_id === categoryId)).toBe(true);
        });

        it('should filter by status', async () => {
            const statusId = 1;
            const hackathons = await db
                .select()
                .from(schema.hackathonBlockchain)
                .where(eq(schema.hackathonBlockchain.status_id, statusId));

            expect(hackathons.every(h => h.status_id === statusId)).toBe(true);
        });
    });
}); 