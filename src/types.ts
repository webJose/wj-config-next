/**
 * Utility type that extracts the optional keys of a given type.
 */
export type OptionalKeys<T> = {
    [K in keyof T]-?: {} extends Pick<T, K> ? K : never;
}[keyof T];

/**
 * Utility type that extracts the required keys of a given type.
 */
export type RequiredKeys<T> = Exclude<keyof T, OptionalKeys<T>>;

/**
 * Utility type that excludes `undefined` from a given union type.
 */
export type NoUndefined<T> = Exclude<T, undefined>;

/**
 * Utility type that merges two types conditionally based on their structure.
 */
export type _Merge<T, NewT, K extends keyof T & keyof NewT> =
    NoUndefined<T[K]> extends Record<any, any>
        ? NoUndefined<NewT[K]> extends Record<any, any>
            ? {} extends Pick<NewT, K>
                ? ConditionedMerge<NoUndefined<T[K]>, NoUndefined<NewT[K]>>
                : Merge<NoUndefined<T[K]>, NoUndefined<NewT[K]>>
            : T[K] | ({} extends Pick<T, K> ? NewT[K] : NoUndefined<NewT[K]>)
        : T[K] | ({} extends Pick<T, K> ? NewT[K] : NoUndefined<NewT[K]>);

export type Merge<T, NewT> = {
    [K in keyof T as K extends RequiredKeys<NewT> ? never : K]: K extends keyof NewT ? _Merge<T, NewT, K> : T[K];
} & {
    [K in keyof T as K extends RequiredKeys<NewT> ? K : never]-?: K extends keyof NewT ? _Merge<T, NewT, K> : T[K];
} & Pick<NewT, Exclude<keyof NewT, keyof T>>;

export type ConditionedMerge<T, NewT> = {
    [K in keyof T]: K extends keyof NewT
        ? NoUndefined<T[K]> extends Record<any, any>
            ? NoUndefined<NewT[K]> extends Record<any, any>
                ? ConditionedMerge<NoUndefined<T[K]>, NoUndefined<NewT[K]>>
                : T[K] | NewT[K]
            : T[K] | NewT[K]
        : T[K];
} & Partial<Pick<NewT, Exclude<keyof NewT, keyof T>>>;

type Predicate = () => boolean;

type ExtractAdded<T> = T extends BBase<any, any, infer A> ? A : never;

export type RouteValuesFn = (name: string) => any;

export type RouteReplacementArg = Record<string, any> | any[] | RouteValuesFn;

export type QueryStringArg = Record<string, any> | string | (() => string | Record<string, any>);

export type UrlBuilderFn = ((routeValues?: RouteReplacementArg, queryString?: QueryStringArg) => string) & {
    /**
     * The original string value associated with this URL segment.
     */
    value?: string;
};

export type HasHost = {
    host: string;
};

export type HasBasePath = {
    basePath: string;
};

/**
 * Utility type that defines the reserved properties in configuration sections
 * for URL-building functions.
 */
export type UrlSectionReserved = {
    /**
     * The host of the URL.
     * 
     * **NOTE**:  Browser projects inherit the host from the current location by default.
     */
    host?: string;
    /**
     * The port of the URL.
     * 
     * **NOTE**:  Browser projects inherit the port from the current location by default.
     */
    port?: number;
    /**
     * The scheme of the URL (e.g., "http" or "https").
     */
    scheme?: string;
    /**
     * The base path the section contributes to the URL.
     */
    basePath?: string;
};

export type UrlBuilderSection<T, TUrl extends keyof T> = {
    buildUrl: (extraPath: string, routeValues?: RouteReplacementArg, queryString?: QueryStringArg) => string;
} & {
    [K in TUrl]: K extends keyof UrlSectionReserved
        ? UrlSectionReserved[K]
        : K extends `_${string}`
          ? T[K]
          : T[K] extends string
            ? UrlBuilderFn
            : T[K] extends Record<string, any>
              ? UrlBuilderSection<T[K], keyof T[K]>
              : T[K];
};

export type UrlBuilderSectionWithCheck<T, TUrl extends keyof T> = T extends HasHost
    ? UrlBuilderSection<T, TUrl>
    : T extends HasBasePath
      ? UrlBuilderSection<T, TUrl>
      : T extends Record<string, any>
        ? {
              [K in TUrl]: UrlBuilderSectionWithCheck<NoUndefined<T[K]>, keyof T[K]>;
          }
        : T;

export type Result<T> = T extends object
    ? T extends readonly unknown[] | Function
        ? T
        : {
              [K in keyof T]: Result<T[K]>;
          }
    : T;

interface BBase<FB extends BBase = never, T = {}, A = {}> {
    addObject<N>(obj: N): BBase<FB, Merge<T, N>, Merge<A, N>>;
    addObject<N>(fn: () => N | Promise<N>): BBase<FB, Merge<T, N>, Merge<A, N>>;
    when<R extends BBase<FB, any, any>>(
        p: Predicate,
        fn: (b: BBase<FB, {}, {}>) => R,
    ): BBase<FB, ConditionedMerge<T, ExtractAdded<R>>, ConditionedMerge<A, ExtractAdded<R>>>;
    configure<U>(fn: (c: T) => U): BBase<FB, U, A>;
    createUrlFunctions<TUrl extends keyof T>(
        wsPropertyNames: TUrl | TUrl[],
        routeValueRegExp?: RegExp,
    ): BBase<
        FB,
        Omit<T, TUrl> & UrlBuilderSectionWithCheck<T, TUrl>,
        Omit<A, TUrl> & UrlBuilderSectionWithCheck<A, TUrl extends keyof A ? TUrl : never>
    >;
    build(): Promise<Result<T>>;
}

interface XBuilder extends BBase<XBuilder> {}

declare const builder: XBuilder;

const config = await builder
    .addObject({ a: 1 })
    .when(
        () => true,
        (b) => b.addObject({ b: false, db: { port: 333 } }).addObject({ c: "a" }),
    )
    .addObject<{ db?: { server: string } }>({ db: { server: "abc.local" } })
    .addObject({
        api: {
            basePath: "/api",
            users: {
                all: "",
                single: "/{id}",
            },
        },
    })
    .configure((c) => (((c as any).added = "yes"), c as Merge<typeof c, { added: string }>))
    .createUrlFunctions("api")
    .build();

declare const xb: XBuilder;

const xconfig = await xb
    .addObject({ a: 1 })
    .when(
        () => true,
        (b) =>
            b
                .addObject({
                    api: {
                        basePath: "/api",
                        users: {
                            basePath: "/users",
                            all: "",
                            single: "/{id}",
                        },
                    },
                })
                .createUrlFunctions("api"),
    )
    // .addObject({
    //   api: {
    //     basePath: '/api',
    //     users: {
    //       basePath: '/users',
    //       all: '',
    //       single: '/{id}'
    //     }
    //   }
    // })
    // .createUrlFunctions('api')
    .build();

xconfig.api?.users.single();
