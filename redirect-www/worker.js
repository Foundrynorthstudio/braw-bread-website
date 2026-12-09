export default {
  fetch(request) {
    const url = new URL(request.url);
    return Response.redirect(`https://brawbread.co.uk${url.pathname}${url.search}`, 301);
  },
};
