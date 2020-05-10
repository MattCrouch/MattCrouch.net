# MattCrouch.net

Personal portfolio site hosted at [MattCrouch.net][mattcrouch.net] 👨‍💻

This site is built using [Gatsby][gatsby] and hosted on [Netlify][netlify].

Any push to master will trigger a build and will update the site automatically.

## Commands

### Build for development

```text
npm run develop
```

This will trigger a regular build, but will also include hot reloading and linting feedback on save.

### Build for production

```text
npm build
```

This will trigger a regular build that is then saved inside the `/public` directory.

Production builds can run locally by using `npm run serve`. This does **not** trigger a production build.

### Clean out local caching

```text
npm run clean
```

Clear any old cached files to start from fresh. This is useful if any old config could have potentially broken something and cached it.

This is rarely used and should only run when the site is behaving strangely. Gatsby is pretty good at handling this cache on its own.

[mattcrouch.net]: https://www.mattcrouch.net
[gatsby]: https://www.gatsbyjs.org/
[netlify]: https://www.netlify.com/
