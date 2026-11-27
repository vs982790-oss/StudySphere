module.exports = function pagination(query, page, pages, baseUrl) {
  const params = new URLSearchParams(query);
  return { page, pages, baseUrl, queryString: params.toString() };
};
