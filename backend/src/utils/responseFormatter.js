function snakeToCamel(str) {
  if (!str) return str;
  return str.replace(/_([a-z])/g, (_, char) => char.toUpperCase());
}

function transformSnakeToCamelObject(obj) {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj !== 'object') return obj;

  if (Array.isArray(obj)) {
    return obj.map(item => transformSnakeToCamelObject(item));
  }

  return Object.keys(obj).reduce((acc, key) => {
    const camelKey = snakeToCamel(key);
    const value = obj[key];

    if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
      acc[camelKey] = transformSnakeToCamelObject(value);
    } else if (Array.isArray(value)) {
      acc[camelKey] = value.map(item =>
        item && typeof item === 'object' ? transformSnakeToCamelObject(item) : item
      );
    } else {
      acc[camelKey] = value;
    }

    return acc;
  }, {});
}

module.exports = {
  snakeToCamel,
  transformSnakeToCamelObject,
};
