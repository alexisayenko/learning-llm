// llm.isayenko.net moved to ai.isayenko.net/llm/; everything else is a static file.
export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname !== 'llm.isayenko.net') return env.ASSETS.fetch(request);
    return Response.redirect(`https://ai.isayenko.net/llm${url.pathname}${url.search}`, 301);
  },
};
