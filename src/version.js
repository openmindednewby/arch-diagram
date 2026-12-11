import pkg from '../package.json' with { type: 'json' };

/** The package version, read from package.json. */
export const version = pkg.version;

/** The package name and version, as written in the generator meta tag. */
export const generator = `${pkg.name} ${pkg.version}`;
