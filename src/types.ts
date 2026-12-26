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

/**
 * Defines the shape of configuration-tracing objects.
 */
export interface Trace {
    [x: string]: IDataSourceInfo | Trace;
}

/**
 * Represents the internal structure used to store tracing information for configuration objects.
 */
type _Traced = {
    /**
     * Trace information for the configuration object, detailing the sources of each value.
     */
    _trace: Trace;
    /**
     * Qualified data sources that contributed to the configuration object.
     */
    _qualifiedDs: IDataSourceInfo[];
};

/**
 * Defines the structure of objects that have been traced for configuration sources, including 
 * trace information and qualified data sources.
 */
export type Traced<T> = T & _Traced;

/**
 * Defines the structure of objects that may have been traced for configuration sources, including 
 * trace information and qualified data sources.
 */
export type TracedPartial<T> = T & Partial<_Traced>;

type ExtractAdded<T> = T extends IBuilderBase<any, any, infer A> ? A : never;

/**
 * Defines the capabilities required from data source information objects used in value tracing.
 */
export interface IDataSourceInfo {
    /**
     * Provides the name of the data source instance that can be used in messages and logs.
     */
    name: string;

    /**
     * Index (position) of the data source object in the builder's list of data sources.
     */
    index?: number;
}

/**
 * Defines the capabilities required from data sources.
 */
export interface IDataSource<T> extends IDataSourceInfo {
    /**
     * Asynchronously obtains the object that will be used as building block in the creation of the final 
     * configuration object.
     */
    getObject(): Promise<T>;

    /**
     * Returns a data source information object on demand.  This is used when building a configuration object with 
     * value tracing.
     */
    trace(): IDataSourceInfo;
}

interface BuilderKind {
    T: unknown;
    A: unknown;
    type: unknown;
}

type Apply<K extends BuilderKind, T, A> = (K & { T: T; A: A })["type"];

declare const addedField: unique symbol;

/**
 * Base builder interface that defines the core methods for building configuration objects.
 */
interface IBuilderBase<K extends BuilderKind, T = {}, A = {}> {
    [addedField]?: A;
    /**
     * Adds the provided data source to the collection of data sources that will be used to build the 
     * configuration object.
     * @param dataSource The data source to include.
     */
    add<N>(dataSource: IDataSource<N>): Apply<K, Merge<T, N>, Merge<A, N>>;
    /**
     * Adds the specified object to the collection of data sources that will be used to build the configuration 
     * object.
     * @param obj Data object to include as part of the final configuration data, or a function that returns said 
     * object.
     */
    addObject<N>(obj: N | (() => N | Promise<N>)): Apply<K, Merge<T, N>, Merge<A, N>>;
    /**
     * Conditions building steps based on the provided predicate.
     * @param predicate Predicate function that is run whenever the build function runs.  If the predicate returns 
     * true, the subsequent building steps will be executed; if it returns false, they will be skipped.
     * @param fn Function that executes whenever the predicate returns true, applying any build steps to the final 
     * configuration object.
     * 
     * @example
     * ```ts
     * const config = wjConfig()
     *   .when(
     *     () => Math.random() > 0.5,
     *     (b) => b
     *       .addObject({ lucky: true })
     *       .configure(c => ({ ...c, luckyWhen: new Date() }))
     *   )
     *   .build();
     * ```
     * 
     * The example adds two building steps, and the resulting configuration type will be:
     * ```ts
     * {
     *   lucky?: boolean,
     *   luckyWhen?: Date,
     * }
     * ```
     * 
     * The properties are optional because TypeScript cannot know if the condition will be met in runtime.
     */
    when<R extends Apply<K, any, any>>(
        predicate: Predicate,
        fn: (b: Apply<K, T, {}>) => R,
    ): Apply<K, ConditionedMerge<T, ExtractAdded<R>>, ConditionedMerge<A, ExtractAdded<R>>>;
    /**
     * Building step that allows arbitrary modifications to the configuration object.
     * @param fn Modification function.  It receives the current configuration object as configured so far in the 
     * builder chain, and is allowed to return pretty much anything.
     * 
     * Normally used to concatenate values such as scopes for SSO authentication, or to transform ISO8601 date strings 
     * into Date objects.
     * 
     * @example
     * ```json
     * {
     *   "sso": {
     *     "auth": {
     *       "clientId": "12345678-1234-1234-1234-123456789012",
     *       "redirectUri": "/",
     *       "authority": "https://login.microsoftonline.com/common",
     *       "clientCapabilities": [ "CP1" ]
     *     },
     *     "scopes": [ "some.api.access" ]
*        }
     * }
     * ```
     * 
     * ```ts
     * const config = await wjConfig()
     *   .addObject(exampleJsonAbove)
     *   .configure(c => ({ 
     *     ...c,
     *     sso: {
     *       ...c.sso,
     *       scopes: c.sso.scopes.map(s => `api://${c.sso.auth.clientId}/${s}`)
     *     } 
     *   }))
     *   .build();
     * ```
     * 
     * Now `config.sso.scopes` will contain the transformed scopes with the API client ID prefixed and ready to be 
     * used, all while not repeating the client ID manually for each scope:  DRY configuration.
     */
    configure<U>(fn: (c: T) => U): Apply<K, U, U>;
    /**
     * Creates URL-building functions in the final configuration object for URL's defined according to the wj-config 
     * standard.
     * @param propertyNames Property name or a list of property names whose values are expected to be objects that 
     * contain host, port, scheme or base path data at some point in their child hierarchy.
     * @param routeValueRegExp Optional regular expression used to identify replaceable route values.  If this is not 
     * provided, then the default regular expression will match route values of the form {<route value name>}, such as 
     * {code} or {id}.
     */
    createUrlFunctions<TUrl extends keyof T>(
        propertyNames: TUrl | TUrl[],
        routeValueRegExp?: RegExp,
    ): Apply<
        K,
        Omit<T, TUrl> & UrlBuilderSectionWithCheck<T, TUrl>,
        Omit<A, TUrl> & UrlBuilderSectionWithCheck<A, TUrl extends keyof A ? TUrl : never>
    >;
    /**
     * Asynchronously builds the final configuration object.
     * @param traceValueSources Optional boolean indicating whether to include tracing information in the resulting 
     * configuration object.
     * 
     * **Note:** The properties `_trace` and `_qualifiedDs` in the resultant configuration object will show up as 
     * optional if a Boolean expression was used to determine whether tracing information should be included, such as 
     * `env.isDevelopment()` to only trace while developing.  If you're always tracing, pass the constant value `true` 
     * to the `traceValueSources` parameter.  This way TypeScript will be certain the tracing information will be 
     * included in the resulting type and `_trace` and `_qualifiedDs` will not show up as optional.
     */
    build(traceValueSources?: false): Promise<Result<T>>;
    /**
     * Asynchronously builds the final configuration object.
     * @param traceValueSources Optional boolean indicating whether to include tracing information in the resulting 
     * configuration object.
     * 
     * **Note:** The properties `_trace` and `_qualifiedDs` in the resultant configuration object will show up as 
     * optional if a Boolean expression was used to determine whether tracing information should be included, such as 
     * `env.isDevelopment()` to only trace while developing.  If you're always tracing, pass the constant value `true` 
     * to the `traceValueSources` parameter.  This way TypeScript will be certain the tracing information will be 
     * included in the resulting type and `_trace` and `_qualifiedDs` will not show up as optional.
     */
    build(traceValueSources: true): Promise<Result<Traced<T>>>;
    /**
     * Asynchronously builds the final configuration object.
     * @param traceValueSources Optional boolean indicating whether to include tracing information in the resulting 
     * configuration object.
     * 
     * **Note:** The properties `_trace` and `_qualifiedDs` in the resultant configuration object will show up as 
     * optional if a Boolean expression was used to determine whether tracing information should be included, such as 
     * `env.isDevelopment()` to only trace while developing.  If you're always tracing, pass the constant value `true` 
     * to the `traceValueSources` parameter.  This way TypeScript will be certain the tracing information will be 
     * included in the resulting type and `_trace` and `_qualifiedDs` will not show up as optional.
     */
    build(traceValueSources?: boolean): Promise<Result<TracedPartial<T>>>;
}

interface StockBuilderKind extends BuilderKind {
    type: IBuilder<this["T"], this["A"]>;
}

interface IBuilder<T = {}, A = {}> extends IBuilderBase<StockBuilderKind, T, A> {
    includeEnvironment(): IEnvAwareBuilder<T, A>;
}

interface EnvAwareBuilderKind extends BuilderKind {
    type: IEnvAwareBuilder<this["T"], this["A"]>;
}

type EnvPredicate = (env: string) => boolean;

interface IEnvAwareBuilder<T = {}, A = {}> extends IBuilderBase<EnvAwareBuilderKind, T, A> {
    when<R extends IEnvAwareBuilder<any, any>>(
        p: EnvPredicate,
        fn: (b: IEnvAwareBuilder<T, {}>) => R,
    ): Apply<EnvAwareBuilderKind, ConditionedMerge<T, ExtractAdded<R>>, ConditionedMerge<A, ExtractAdded<R>>>;
}

declare const builder: IBuilder;

const config = await builder
    .addObject({ a: 1 })
    .when(
        () => true,
        (b) => b.addObject({ b: false, db: { port: 333 } }).addObject({ c: "a" }),
    )
    .addObject({ db: { server: "abc.local" } })
    .addObject({
        api: {
            basePath: "/api",
            users: {
                all: "",
                single: "/{id}",
            },
        },
    })
    .configure((c) => ({
        ...c,
        added: "yes",
    }))
    .createUrlFunctions("api")
    .build();

declare const eb: IEnvAwareBuilder;

const eConfig = await eb
    .addObject({ a: 1 })
    .when(
        (e) => e === 'production',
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
    .when(
        (e) => e === "production",
        (b) => b.addObject({ prod: true }),
    )
    .build();

eConfig.api?.users.single();
