import { describe, it, expect, beforeEach } from 'vitest';
import { db } from '@/db';
import { getAllCardbacks, BUILTIN_CARDBACKS, type CardbackOption } from './cardbackLibrary';

describe('Cardback Library', () => {
    beforeEach(async () => {
        await db.cardbacks.clear();
    });

    describe('BUILTIN_CARDBACKS', () => {
        it('should have at least one built-in cardback', () => {
            expect(BUILTIN_CARDBACKS.length).toBeGreaterThanOrEqual(1);
        });

        it('should have valid structure for each built-in cardback', () => {
            for (const cb of BUILTIN_CARDBACKS) {
                expect(cb.id).toBeDefined();
                expect(cb.name).toBeDefined();
                expect(cb.imageUrl).toBeDefined();
                expect(cb.source).toBe('builtin');
            }
        });

        it('should have IDs starting with cardback_builtin_', () => {
            for (const cb of BUILTIN_CARDBACKS) {
                expect(cb.id.startsWith('cardback_builtin_')).toBe(true);
            }
        });

        it('provides distinct, bleed-ready images for all three tree backs', () => {
            const names = ['Tree', 'Little Tree', 'Little Tree Proxies'];
            const trees = BUILTIN_CARDBACKS.filter(cb => names.includes(cb.name));
            expect(trees.map(cb => cb.name)).toEqual(names);
            expect(new Set(trees.map(cb => cb.imageUrl)).size).toBe(names.length);
            expect(trees.every(cb => cb.imageUrl && cb.hasBuiltInBleed)).toBe(true);
        });

        it('keeps the offset scales at the trim edges when adding bleed', () => {
            const gauge = BUILTIN_CARDBACKS.find(cb => cb.id === 'cardback_builtin_offset_check');
            expect(gauge).toMatchObject({
                name: 'Offset Check',
                imageUrl: expect.stringContaining('offset-check-card-back.png'),
                hasBuiltInBleed: false,
            });
        });
    });

    describe('getAllCardbacks', () => {
        it('lists all built-ins in picker order before uploaded backs', async () => {
            // Pre-add builtin cardbacks to database
            for (const cardback of BUILTIN_CARDBACKS) {
                await db.cardbacks.add({
                    id: cardback.id,
                    sourceUrl: cardback.imageUrl,
                    hasBuiltInBleed: cardback.hasBuiltInBleed,
                });
            }

            await db.cardbacks.add({
                id: 'cardback_uploaded_ace',
                sourceUrl: 'uploaded://Ace.png',
            });

            const cardbacks = await getAllCardbacks();
            expect(cardbacks.map(cb => cb.id)).toEqual([
                ...BUILTIN_CARDBACKS.map(cb => cb.id),
                'cardback_uploaded_ace',
            ]);
            expect(cardbacks.slice(0, BUILTIN_CARDBACKS.length).every(cb => cb.source === 'builtin')).toBe(true);
        });

        it('should include uploaded cardbacks', async () => {
            // Add an uploaded cardback to the database (using cardback_ prefix)
            await db.cardbacks.add({
                id: 'cardback_uploaded_test1',
                sourceUrl: 'uploaded://cardback1.png',
            });

            const cardbacks = await getAllCardbacks();
            const uploadedCardback = cardbacks.find((c: CardbackOption) => c.id === 'cardback_uploaded_test1');

            expect(uploadedCardback).toBeDefined();
            expect(uploadedCardback?.source).toBe('uploaded');
        });

        it('should include MPC-imported cardbacks', async () => {
            // Add an MPC cardback (using cardback_ prefix)
            await db.cardbacks.add({
                id: 'cardback_mpc_abc123',
                sourceUrl: 'mpc://abc123',
                hasBuiltInBleed: true,
            });

            const cardbacks = await getAllCardbacks();
            const mpcCardback = cardbacks.find((c: CardbackOption) => c.id === 'cardback_mpc_abc123');

            expect(mpcCardback).toBeDefined();
            expect(mpcCardback?.source).toBe('uploaded'); // MPC cardbacks stored as uploaded
        });
    });
});
