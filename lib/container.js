/**
 * @typedef ResolverInterface
 * @property {ResolverInterface_resolve} resolve
 * @property {ResolverInterface_scope} scope
 */
/**
 * @callback ResolverInterface_resolve
 * @param {ServiceContainer} container
 * @returns {*}
 */
/**
 * @callback ResolverInterface_scope
 * @returns {ResolverInterface}
 */


/**
 * @callback serviceContainerCallback
 * @param {ServiceContainer} container
 */


class ServiceContainer {
    /**
     * @param {ServiceContainer|null} parent
     */
    constructor(parent = null) {
        /**
         * @type {Map<*, ResolverInterface>}
         */
        this._resolvers = new Map();
        /**
         * @type {ServiceContainer|null}
         */
        this._parent = parent;
    }

    /**
     * @param {*} key
     * @param {ResolverInterface} resolver
     */
    setResolver(key, resolver) {
        this._resolvers.set(key, resolver);
    }

    /**
     * @param {*} key
     * @param {*} value
     */
    value(key, value) {
        this.setResolver(key, new ValueResolver(value));
    }

    /**
     * @param {*} key
     * @param {serviceContainerCallback} callback
     * @param {boolean} isGlobal
     */
    instance(key, callback, isGlobal = false) {
        this.setResolver(key, new InstanceResolver(callback, isGlobal));
    }

    /**
     * @param {*} key
     * @param {serviceContainerCallback} callback
     */
    factory(key, callback) {
        this.setResolver(key, new FactoryResolver(callback));
    }

    /**
     * @param {*} key
     * @returns {*}
     */
    resolve(key) {
        const resolver = this._getResolver(key);
        return resolver ? resolver.resolve(this) : null;
    }

    /**
     * @param {*} key
     * @returns {ResolverInterface|null}
     * @private
     */
    _getResolver(key) {
        if (this._resolvers.has(key)) {
            return this._resolvers.get(key);
        }

        if (this._parent === null) {
            return null;
        }

        const parentResolver = this._parent._getResolver(key);
        if (parentResolver === null) {
            return null;
        }

        const scopedResolver = parentResolver.scope();
        this._resolvers.set(key, scopedResolver);
        return scopedResolver;
    }

    /**
     * @returns {ServiceContainer}
     */
    scope() {
        return new ServiceContainer(this);
    }
}

class ValueResolver {
    /**
     * @param {*} value
     */
    constructor(value) {
        this.value = value;
    }

    /**
     * @returns {*}
     */
    resolve() {
        return this.value;
    }

    /**
     * @returns {ResolverInterface}
     */
    scope() {
        return this;
    }
}

class FactoryResolver {
    /**
     * @param {serviceContainerCallback} callback
     */
    constructor(callback) {
        this.callback = callback;
    }

    /**
     * @param {ServiceContainer} serviceContainer
     * @returns {*}
     */
    resolve(serviceContainer) {
        return this.callback(serviceContainer);
    }

    /**
     * @returns {ResolverInterface}
     */
    scope() {
        return this;
    }
}

class InstanceResolver {
    /**
     * @param {serviceContainerCallback} callback
     * @param {boolean} isGlobal
     */
    constructor(callback, isGlobal = false) {
        this.callback = callback;
        this.isGlobal = isGlobal;
        this.value = null;
        this.isResolved = false;
    }

    /**
     * @param {ServiceContainer} serviceContainer
     * @returns {*}
     */
    resolve(serviceContainer) {
        if (this.isResolved === false) {
            this.value = this.callback(serviceContainer);
            this.isResolved = true;
        }
        return this.value;
    }

    /**
     * @returns {ResolverInterface}
     */
    scope() {
        if (this.isGlobal) {
            return this;
        }
        return new InstanceResolver(this.callback);
    }
}

module.exports = {
    ServiceContainer
};