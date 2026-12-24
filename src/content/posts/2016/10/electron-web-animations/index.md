---
title: Electron app and Web Animations API tutorials
date: 2016-10-30 12:00:00
featuredImage: ./web-animations-api.jpg
tags:
  - JavaScript
  - Tutorial
  - Electron
  - Web animations
  - API
---

It's a double-whammy of me in the latest edition of [Web Designer][web designer]! Aren't you lucky. It's a bit of a mixed bag, too. New developments in two completely separate areas.

## Building an Electron App

![Electron App Image][electron app image]

Here's a new one - how can you use your web development skills to create a native application? Well, the team over at [Electron][electron] can help you do just that.

Originally built for the Atom code editor, Electron allows you to use plain old HTML and CSS to create an application powered by JavaScript. What's more, you don't have to worry about browser inconsistencies as your app ships with an up-to-date version of Chromium built in!

In this tutorial we're making an image resizer application courtesy of a few Node libraries. Yes, you can even include Node in your application and run libraries from npm like you always wanted. It's great fun and worth checking out.

## Web Animations API

![Web Designer magazine tutorial page "Get creative with the Web Animations API", with an animated demo on screen][web animations api image]

Back to the browser now. For a while we've been using the wonders of CSS animations to get simple animations performing well on whatever device. The problem is that if you wanted to control those animations, you were limited to JavaScript solutions that either killed performance or were impractical for large-scale use.

With the Web Animations API the browser opens up the same CSS animations experience to JavaScript through easy-to-use APIs. It's as simple as keyframes in CSS with the JavaScript interfaces you're used to already.

This tutorial focuses on making a preloading animation. Granted, I'm no graphic designer, but the crude attempts at planets will orbit the sun at a speed depending on the progress made. It's a little bit [Space Jam][space jam], but it should help get the ideas across.

[electron app image]: ./electron.jpg
[web animations api image]: ./web-animations-api.jpg
[web designer]: https://web.archive.org/web/20160627194458/http://www.webdesignermag.co.uk/
[electron]: https://www.electronjs.org/
[space jam]: https://web.archive.org/web/20161030014415/http://www.warnerbros.com/archive/spacejam/movie/jam.htm
