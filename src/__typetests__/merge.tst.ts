import { describe, test, expect, type _ } from "tstyche";
import type { _Merge, Merge, Result } from "../types.js";

describe("_Merge", () => {
    test("Should constrain the key type to keys present in both types.", () => {
        type A = { a: string; b: number };
        type B = { b: string; c: boolean };
        expect<_Merge<_, _, _>>().type.toBeInstantiableWith<[A, B, "b"]>();
        expect<_Merge<_, _, _>>().type.not.toBeInstantiableWith<[A, B, "c"]>();
    });
    test("Should correctly merge overlapping keys.", () => {
        type A = { a: string; b?: number };
        type B = { b: string; c: boolean };
        type R = _Merge<A, B, "b">;
        expect<R>().type.toBe<number | string | undefined>();
    });
    /*
    _Merge is used only for keys present in both types.  ConditionedMerge
    is used for merging when the key is optional in the new type, so new 
    direct properties are set as optional.
    */
    test("Should recurse using ConditionedMerge on incoming optional properties.", () => {
        type A = { a: { x: number } };
        type B = { a?: { y: string } };
        type R = _Merge<A, B, "a">;
        expect<R>().type.toBe<{ x: number; y?: string }>();
    });
    test("Should not recurse on incoming required properties.", () => {
        type A = { a: { x: number } };
        type B = { a: { y: string } };
        type R = _Merge<A, B, "a">;
        expect<R>().type.toBe<{ x: number; y: string }>();
    });
});

describe("Merge", () => {
    describe("Optional properties of NewT found in T", () => {
        /*
        Optional properties of NewT that are found in T preserve optionality
        found in T, along with properties of T that are not present in NewT.
        */
        test("Should preserve optionality of properties found in both types.", () => {
            type A = {
                a?: string;
                b: number;
            };
            type B = {
                a?: number;
                b?: boolean;
            };
            type R = Merge<A, B>;
            expect<R>().type.toBe<{ a?: number | string; b: boolean | number }>();
        });
        test("Should merge 2 POJO's together.", () => {
            type A = {
                a?: {
                    x: string;
                };
            };
            type B = {
                a?: {
                    y: number;
                };
            };
            type R = Merge<A, B>;

            expect<R>().type.toBe<{ a?: { x: string; y?: number } }>();
        });
    });
    describe("Required properties of NewT found in T", () => {
        /*
        Required properties of NewT that are found in T are forced to be
        required in the resulting merged type, regardless of their 
        optionality in T.
        */
        test("Should force required properties of NewT to be required.", () => {
            type A = {
                a: string;
                b?: boolean;
            };
            type B = { b: number };
            type R = Merge<A, B>;
            expect<R>().type.toBeAssignableTo<{ b: number | boolean }>();
        });
        test("Should merge 2 POJO's together on key sharing.", () => {
            type A = {
                a?: {
                    x: string;
                };
            };
            type B = {
                a: {
                    y: number;
                };
            };
            type R = Merge<A, B>;
            expect<R>().type.toBe<{ a: { x: string; y: number } }>();
        });
    });
    describe("Incoming new properties", () => {
        /*
        Incoming new properties from NewT that are not present in T
        should be added to the resulting merged type respecting 
        their optionality in NewT.
        */
        test("Should add incoming new optional properties.", () => {
            type A = {
                a: string;
            };
            type B = {
                b?: number;
            };
            type R = Merge<A, B>;
            expect<R>().type.toBe<{ a: string; b?: number }>();
        });
        test("Should add incoming new required properties.", () => {
            type A = {
                a: string;
            };
            type B = {
                b: number;
            };
            type R = Merge<A, B>;
            expect<R>().type.toBe<{ a: string; b: number }>();
        });
    });
});
