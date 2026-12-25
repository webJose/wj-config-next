import { describe, test, expect } from "tstyche";
import type { NoUndefined, OptionalKeys, RequiredKeys } from "../types.js";

describe("OptionalKeys & RequiredKeys", () => {
    test("Should correctly identify optional keys.", () => {
        type Test = {
            required: string;
            optional?: number;
            anotherOptional?: boolean;
        };
        type Optional = OptionalKeys<Test>;
        expect<Optional>().type.toBe<"optional" | "anotherOptional">();
    });
    test("Should correctly identify required keys.", () => {
        type Test = {
            required: string;
            anotherRequired: boolean;
            optional?: number;
            anotherOptional?: boolean;
        };
        type Required = RequiredKeys<Test>;
        expect<Required>().type.toBe<"required" | "anotherRequired">();
    });
});

describe("NoUndefined", () => {
    test("Should correctly exclude undefined from a type.", () => {
        type Test = string | number | undefined;
        type Result = NoUndefined<Test>;
        expect<Result>().type.toBe<string | number>();
    });
    test("Should not remove null from a type.", () => {
        type Test = string | null | undefined;
        type Result = NoUndefined<Test>;
        expect<Result>().type.toBe<string | null>();
    });
});
