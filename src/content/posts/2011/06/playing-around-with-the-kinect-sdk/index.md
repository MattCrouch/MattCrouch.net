---
title: Playing around with the Kinect SDK
date: 2011-06-16 22:56:57
featuredImage: ./body-point-example.png
tags:
  - C#
  - Code
  - Experiment
  - Kinect
  - SDK
---

The Kinect SDK was due to be released "sometime in Spring" and in was announced yesterday almost out of the blue that this day would be today. Awesome. So From about half five this afternoon I've been playing around with a few basics of the SDK.

![The Kinect sensor with labels for its 3D depth sensors, RGB camera, multi-array microphone and motorised tilt][kinect]

I can't really tell you any more than what [Channel 9][channel 9 kinect quickstarts] shows you how to do in it's Quick Start guides as that's all I've done pretty much, assuming you don't count the mashing of two things together that I just did and hoped it works.

When you install the SDK you get a couple of cool demos to play around with, which were both apparently made in about 30 minutes by people who know what they're doing. The Shape Game demonstrates all you can do with the SDK, with things such as skeletal tracking, voice commands and the like. All the code for that is also supplied so you can see how it ticks.

The Kinect SDK runs in a variety of different languages, but all of similar nature. So don't think you can go and run, say, [Actionscript][kinect actionscript library] and hope they stitch together well. But they've got your C#, C++, Visual Basic (which I dabbled in at school) type things to code with your hearts out.

I haven't touched Visual Basic in donkey's yonks, so I made a choice and went for C# to develop in, mainly because it was the first one I saw. It might turn out to be a good choice, or indeed bite me in the arse.

![Matt in front of the Kinect camera, with coloured circles tracking his head and hands][body point example]

Having avoided doing anything like C# before, it's a bit daunting, but like I mentioned before following Channel 9's guides I was quite quickly able to get my head around not only Microsoft Visual C# 2010, but also the ins and outs of the SDK, drawing an image from the bytes and full skeletal tracking. Awesomesauce.

So one tip for you if you've never tried this before, just give it a go. Even if it's just watching the Channel 9 videos (which literally hold your hand through every step) or loading up an example document and changing a few lines of code to get a different results. Who knows, you could be [wob-wob-wob][kinect dubstep]'ing your way to the next big thing!

[kinect]: ./kinect.jpg
[body point example]: ./body-point-example.png
[channel 9 kinect quickstarts]: https://web.archive.org/web/20110618044440/http://channel9.msdn.com/series/KinectSDKQuickstarts/
[kinect actionscript library]: https://web.archive.org/web/20110623232652/http://www.blog.mpcreation.pl/as3-libraries-for-microsoft-kinect/
[kinect dubstep]: https://www.youtube.com/watch?v=lqxUzhDIdqo
