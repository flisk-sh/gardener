// Stands in for the bound inference Worker: what `run` returns is the answer's text.
export const inference = (run) => ({
  fetch: async (url, init) => {
    const { response } = await run(url, JSON.parse(init.body));
    return Response.json({ content: [{ type: 'text', text: typeof response === 'string' ? response : JSON.stringify(response) }] });
  },
});
