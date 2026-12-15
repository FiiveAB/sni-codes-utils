const sniCodes2007 = require('./sni_codes.json');
const sniCodes2025 = require('./sni_codes_2025.json');
const createFuseInstance = require('./fuse');

const DEFAULT_VERSION = '2007';

const codesByVersion = new Map([
    ['2007', sniCodes2007],
    ['2025', sniCodes2025]
]);

const catalogs = new Map();

// Build an index for faster keyword searches
function buildKeywordIndex(sniCodes) {
    const keywordIndex = new Map();
    sniCodes.forEach(sni => {
        const words = new Set(sni.description.toLowerCase().split(' '));
        words.forEach(word => {
            if (!keywordIndex.has(word)) {
                keywordIndex.set(word, []);
            }
            keywordIndex.get(word).push(sni);
        });
    });
    return keywordIndex;
}

function getCatalog(options) {
    if (typeof options === 'string') {
        throw new TypeError(`Pass the SNI version as an object: { version: '${options}' }`);
    }

    const { version = DEFAULT_VERSION } = options || {};
    if (!codesByVersion.has(version)) {
        throw new Error(`Unknown SNI version: ${version}. Use one of the strings: ${[...codesByVersion.keys()].map(key => `'${key}'`).join(', ')}`);
    }

    if (!catalogs.has(version)) {
        const sniCodes = codesByVersion.get(version);
        catalogs.set(version, {
            sniCodes,
            keywordIndex: buildKeywordIndex(sniCodes),
            fuse: createFuseInstance(sniCodes),
            searchCache: new Map()
        });
    }
    return catalogs.get(version);
}

function searchWithIndex(keywordIndex, keyword) {
    const lowerKeyword = keyword.trim().toLowerCase();
    return keywordIndex.get(lowerKeyword) || [];
}

function validateSniCode(code, options) {
    if (typeof code !== 'string') {
        throw new Error('SNI code must be a string');
    }
    return getCatalog(options).sniCodes.some(sni => sni.code === code.trim());
}

function calculateRelevance(score) {
    return ((1 - score) * 100).toFixed(2);
}

function searchSniCodes(keyword, options) {
    const { keywordIndex, fuse, searchCache } = getCatalog(options);

    if (!keyword || typeof keyword !== 'string' || keyword.trim().length < 2) {
        return [];
    }

    const trimmedKeyword = keyword.trim().toLowerCase();

    if (searchCache.has(trimmedKeyword)) {
        return searchCache.get(trimmedKeyword);
    }

    const indexedResults = searchWithIndex(keywordIndex, trimmedKeyword);

    if (indexedResults.length > 0) {
        const results = indexedResults.map(sni => ({
            code: sni.code,
            description: sni.description,
            relevance: '100'  // Exact match from index
        }));

        // Cache the result
        searchCache.set(trimmedKeyword, results);
        return results;
    }

    // Fallback to Fuse.js search if no index matches
    const fuseResults = fuse.search(trimmedKeyword);
    const results = fuseResults.map(result => ({
        code: result.item.code,
        description: result.item.description,
        relevance: calculateRelevance(result.score)
    }));

    searchCache.set(trimmedKeyword, results);
    return results;
}

function getSniCodeDetails(code, options) {
    if (typeof code !== 'string') {
        throw new Error('SNI code must be a string');
    }
    return getCatalog(options).sniCodes.find(sni => sni.code === code.trim()) || null;
}

function debounce(func, delay) {
    let timeout;
    return function (...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), delay);
    };
}

function autocomplete(keyword, options) {
    const { keywordIndex } = getCatalog(options);

    if (!keyword || typeof keyword !== 'string' || keyword.trim().length < 2) {
        return [];
    }

    const lowerKeyword = keyword.trim().toLowerCase();
    const results = searchWithIndex(keywordIndex, lowerKeyword).slice(0, 5);  // Limit suggestions to 5 items
    return results.map(sni => sni.description);
}

// Wrap autocomplete with debounce
const scheduleAutocomplete = debounce(autocomplete, 300);

function debouncedAutocomplete(keyword, options) {
    // An error thrown inside the timer could not be caught by the caller
    getCatalog(options);
    scheduleAutocomplete(keyword, options);
}

module.exports = {
    validateSniCode,
    searchSniCodes,
    getSniCodeDetails,
    autocomplete,
    debouncedAutocomplete
};