export const onRequest: PagesFunction<{ASSETS:Fetcher}> = ({request,env}) => env.ASSETS.fetch(request);
