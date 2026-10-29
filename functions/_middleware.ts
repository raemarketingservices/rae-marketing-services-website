export const onRequest: PagesFunction<{APP_URL:string}> = async ({request,env,next}) => {
  const url=new URL(request.url);
  if(env.APP_URL?.startsWith('https://') && (url.hostname.endsWith('.pages.dev') || url.hostname==='www.raemarketingservices.com')) {
    const target=new URL(env.APP_URL);target.pathname=url.pathname;target.search=url.search;
    return Response.redirect(target.toString(),301);
  }
  return next();
};
