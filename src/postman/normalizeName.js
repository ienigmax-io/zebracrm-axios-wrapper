function normalizeName(name) {
  if (!name || typeof name !== 'string') {
    return 'unnamedEndpoint';
  }

  return name
    .trim()
    .replace(/[^a-zA-Z0-9]+(.)/g, (_, group) => group.toUpperCase())
    .replace(/^[^a-zA-Z]+/, '')
    .replace(/^(.)/, (first) => first.toLowerCase()) || 'unnamedEndpoint';
}

module.exports = {
  normalizeName
};
