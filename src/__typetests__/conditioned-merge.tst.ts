import { describe, test, expect } from "tstyche";
import type { ConditionedMerge } from "../types.js";

describe("ConditionedMerge", () => {
    describe("Properties of T", () => {
        test("Should transfer properties in T not found in NewT without change.", () => {
            type A = {
                a: string;
            };
            type B = {
                b?: number;
            };
            type R = ConditionedMerge<A, B>;
            expect<R>().type.toBeAssignableTo<A>();
        });
        test("Should merge the types of overlapping properties.", () => {
            type A = {
                a: string;
            };
            type B = {
                a: number;
            };
            type R = ConditionedMerge<A, B>;
            expect<R>().type.toBe<{ a: string | number }>();
            type C = {
                a: {
                    d: string;
                };
            }
            expect<ConditionedMerge<A, C>>().type.toBe<{ a: string | { d: string } }>();
            expect<ConditionedMerge<C, A>>().type.toBe<{ a: string | { d: string } }>();
        });
        test("Should add as optional properties those in NewT not found in T.", () => {
            type A = {
                a: string;
            };
            type B = {
                b: number;
            };
            type R = ConditionedMerge<A, B>;
            expect<R>().type.toBe<{ a: string; b?: number }>();
        });
        test("Should recursively merge nested objects.", () => {
            type A = {
                a: {
                    x: string;
                };
            };
            type B = {
                a: {
                    y: number;
                };
            };
            type R = ConditionedMerge<A, B>;
            expect<R>().type.toBe<{ a: { x: string; y?: number } }>();
        });
    });
    describe("New properties from NewT", () => {
        test("Should be added as optional properties.", () => {
            type A = {
                a: string;
            };
            type B = {
                b: number;
            };
            type R = ConditionedMerge<A, B>;
            expect<R>().type.toBe<{ a: string; b?: number }>();
        });
    });
});
