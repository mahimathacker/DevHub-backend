import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Request, Response } from 'express';
import { getAllHackathons, getHackathonById, getActiveHackathons } from '../handlers/hackathon.handler';
import { db } from '../database';

// Create chainable mock functions
const createMockQuery = (returnValue: any) => {
    const mockQuery = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue(returnValue),
        select: vi.fn().mockReturnThis(),
        groupBy: vi.fn().mockReturnThis(),
    };
    return mockQuery;
};

// Mock the database
vi.mock('../database', () => ({
    db: {
        select: vi.fn(() => createMockQuery(mockHackathons))
    }
}));

// Mock data
const mockHackathons = [
    {
        id: 1,
        title: 'Test Hackathon 1',
        hackathon_url: 'https://test1.com',
        location: 'Online',
        description: 'Test Description 1',
        start_date: new Date(),
        end_date: new Date(),
        submission_periods: 'Open',
        total_prize: 1000,
        category_id: 1,
        location_id: 1,
        status_id: 1,
        created_at: new Date(),
        updated_at: new Date(),
        thumbnail_url: 'https://example.com/thumbnail1.jpg',
        organizer_name: 'Test Organizer 1',
        schedule: [],
        price_list: [],
        category_tags: [],
        judges: []
    },
    {
        id: 2,
        title: 'Test Hackathon 2',
        hackathon_url: 'https://test2.com',
        location: 'Online',
        description: 'Test Description 2',
        start_date: new Date(),
        end_date: new Date(),
        submission_periods: 'Open',
        total_prize: 2000,
        category_id: 2,
        location_id: 1,
        status_id: 1,
        created_at: new Date(),
        updated_at: new Date(),
        thumbnail_url: 'https://example.com/thumbnail2.jpg',
        organizer_name: 'Test Organizer 2',
        schedule: [],
        price_list: [],
        category_tags: [],
        judges: []
    }
];

describe('Hackathon Handler', () => {
    let mockReq: Partial<Request>;
    let mockRes: Partial<Response>;
    let jsonMock: ReturnType<typeof vi.fn>;

    beforeEach(() => {
        jsonMock = vi.fn();
        mockRes = {
            status: vi.fn().mockReturnThis(),
            json: jsonMock,
            send: vi.fn(),
            sendStatus: vi.fn().mockReturnThis(),
        } as unknown as Response;

        mockReq = {
            query: {},
            params: {},
        } as Partial<Request>;

        // Reset mock implementations
        vi.clearAllMocks();
    });

    describe('getAllHackathons', () => {
        it('should return hackathons with default pagination', async () => {
            await getAllHackathons(mockReq as Request, mockRes as Response);

            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({
                data: expect.any(Array),
                limit: 10,
                hasMore: false
            }));
        });

        it('should handle keyword search', async () => {
            mockReq.query = { keyword: 'test' };
            await getAllHackathons(mockReq as Request, mockRes as Response);

            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(jsonMock).toHaveBeenCalled();
        });

        it('should handle sorting', async () => {
            mockReq.query = { sortby: 'prize_high' };
            await getAllHackathons(mockReq as Request, mockRes as Response);

            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(jsonMock).toHaveBeenCalled();
        });
    });

    describe('getHackathonById', () => {
        it('should return a hackathon by id', async () => {
            mockReq.params = { id: '1' };
            await getHackathonById(mockReq as Request<{ id: string }>, mockRes as Response);

            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({
                data: expect.any(Array)
            }));
        });

        it('should handle invalid id format', async () => {
            mockReq.params = { id: 'invalid' };
            await getHackathonById(mockReq as Request<{ id: string }>, mockRes as Response);

            expect(mockRes.status).toHaveBeenCalledWith(400);
            expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({
                error: 'Bad Request'
            }));
        });
    });

    describe('getActiveHackathons', () => {
        it('should return active hackathons', async () => {
            await getActiveHackathons(mockReq as Request, mockRes as Response);

            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({
                data: expect.any(Array)
            }));
        });

        it('should handle keyword search in active hackathons', async () => {
            mockReq.query = { keyword: 'test' };
            await getActiveHackathons(mockReq as Request, mockRes as Response);

            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(jsonMock).toHaveBeenCalled();
        });
    });

    // Error handling tests
    describe('Error Handling', () => {
        it('should handle database errors', async () => {
            vi.spyOn(db, 'select').mockImplementationOnce(() => {
                throw new Error('Database error');
            });

            await getAllHackathons(mockReq as Request, mockRes as Response);

            expect(mockRes.status).toHaveBeenCalledWith(500);
            expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({
                error: 'Internal Server Error'
            }));
        });
    });
}); 