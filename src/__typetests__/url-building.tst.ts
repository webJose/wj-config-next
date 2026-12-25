import { describe, test, expect } from "tstyche";
import type { RouteValuesFn, RouteReplacementArg, QueryStringArg, UrlBuilderFn, UrlBuilderSectionWithCheck, Result } from "../types.js";

describe("URL Building", () => {
    test("RouteReplacementArg should accept arrays, objects, and functions.", () => {
        expect<RouteReplacementArg>().type.toBeAssignableFrom<any[]>();
        expect<RouteReplacementArg>().type.toBeAssignableFrom<Record<string, any>>();
        expect<RouteReplacementArg>().type.toBeAssignableFrom<RouteValuesFn>();
    });
    test("QueryStringArg should accept objects, strings, and functions.", () => {
        expect<QueryStringArg>().type.toBeAssignableFrom<Record<string, any>>();
        expect<QueryStringArg>().type.toBeAssignableFrom<string>();
        expect<QueryStringArg>().type.toBeAssignableFrom<() => string>();
        expect<QueryStringArg>().type.toBeAssignableFrom<() => Record<string, any>>();
    });
    describe("UrlBuilderFn", () => {
        test("Should be callable with the expected argument types.", () => {
            expect<UrlBuilderFn>().type.toBeCallableWith();
            expect<UrlBuilderFn>().type.toBeCallableWith(undefined, undefined);
            expect<UrlBuilderFn>().type.toBeCallableWith(() => 123);
            expect<UrlBuilderFn>().type.toBeCallableWith(() => "extraPath");
            expect<UrlBuilderFn>().type.toBeCallableWith(() => true);
            expect<UrlBuilderFn>().type.toBeCallableWith(() => null);
            expect<UrlBuilderFn>().type.toBeCallableWith({ a: "b" }, undefined);
            expect<UrlBuilderFn>().type.toBeCallableWith(["extraPath"]);
            expect<UrlBuilderFn>().type.toBeCallableWith({ a: "b" }, () => "a=b");
            expect<UrlBuilderFn>().type.toBeCallableWith({ a: "b" }, () => ({ a: 'b' }));
            expect<UrlBuilderFn>().type.toBeCallableWith(undefined, { a: 'b' });
            expect<UrlBuilderFn>().type.toBeCallableWith(undefined, "a=b");
        });
        test("Should not be callable with unexpected argument types.", () => {
            expect<UrlBuilderFn>().type.not.toBeCallableWith(123);
            expect<UrlBuilderFn>().type.not.toBeCallableWith("something");
            expect<UrlBuilderFn>().type.not.toBeCallableWith(false);
            expect<UrlBuilderFn>().type.not.toBeCallableWith(null);
        });
        test("Should have the value property.", () => {
            expect<UrlBuilderFn>().type.toHaveProperty("value");
        });
        test("Should only accept strings in its value property.", () => {
            expect<UrlBuilderFn['value']>().type.toBeAssignableFrom('abc');
            expect<UrlBuilderFn['value']>().type.not.toBeAssignableFrom(123);
            expect<UrlBuilderFn['value']>().type.not.toBeAssignableFrom(true);
            expect<UrlBuilderFn['value']>().type.not.toBeAssignableFrom(null);
        });
    });
    describe("UrlBuilderSectionWithCheck", () => {
        test("Should leave a section unchanged when no host or base path is found.", () => {
            const section = {
                "a": 1
            };
            expect<UrlBuilderSectionWithCheck<typeof section, keyof typeof section>>().type.toBeAssignableFrom(section);
        });
        test("Should transform a section with a base path property.", () => {
            const section = {
                basePath: "/api",
                "a": 1
            };
            expect<UrlBuilderSectionWithCheck<typeof section, keyof typeof section>>().type.toHaveProperty("buildUrl");
        });
    });
});
