declare module 'virtual:api' {
  const api: Record<string, import('./api-types.js').Api>;
  export default api;
}
