---
title: Scaling instruments in Moto
date: 2012-04-23 20:01:28
featuredImage: ./excel-graph-equation.png
tags:
  - Excel
  - Function
  - Kinect
  - Scaling
  - SDK
  - WPF
---

I’m creating a Kinect experience called [Moto][moto] at the moment (you’ve probably heard me banging on about it somewhere) where you get to play air instruments for realsies. There’s guitars and drum kits superimposed on the screen it’s magical:

![Moto drawing an outlined guitar over Matt's body in the camera feed, the neck following his hand][guitar overlay]

But how do you make it follow the player? That bit’s pretty simple. On every frame you just map the dimensions of the image to the appropriate point on the player using `MapSkeletonPointToColor()`. It’s all just Cartesian co-ordinates – X and Y. The real complicated thing is when you get the Z-axis involved. Not exactly used to that.

The method I used to get scaling to work is all but technical. Really. I stuck my hands in the air and took pictures of them.

The room I develop in is pretty small – it’s about 3m between the Kinect’s position and the door. Using my [Limb Position Snapshot Github][limb position snapshot github] tool (Yeah, it’s on Github, go check that out) I was able to pinpoint 1, 2 and 3 metres away from my Kinect and marked them on the floor with post-it notes. More scientific methods of measurements are available I’m sure.

![Matt standing 3 metres from the Kinect, holding a poster tube out in front of him][3 metres]
![Matt standing 2 metres from the Kinect, holding the poster tube out at arm's width][2 metres]
![Matt at 1 metre from the Kinect, close enough that the poster tube fills most of the frame][1 metre]

Then I stuck my hands out at the width of whatever instrument I was measuring. I knew the neck of the guitar was about 70cm, the drum kit is about a metre wide etc. The images above are the original images for the Wall of Sound before I made it a bit bigger.

Seeing as that poster tube was a fixed width every time I took the picture, I can measure the width in pixels it will be on screen at 3, 2 and 1 metre away.

![Photoshop with a rectangular selection around the poster tube, the Info panel showing it as 336 pixels wide][photoshop pixel measure]

Then you just chuck it into Excel and make a graph out of it.

![Excel scatter graph of guitar width in pixels against distance, with an exponential trendline and its equation][excel exponential]

As your Maths teacher drilled into you in school the more points you can get the more accurate your graph will be, but because I’m stupid I used only 3 points.

Inputting the distances in centimetres (metres is a better idea, as Kinect sees Z in metres) alongside the width in pixels and going to Insert –> Scatter Graph you get this lovely graph. Right click a point and going to ‘Format Trendline’ brings this box up. Click ‘Exponential’ on the trend type and the ‘Display Equation on chart’ checkbox and close.

![Excel's Format Trendline dialog with Exponential and "Display Equation on chart" selected][excel graph equation]

That’s what gives you that funky ‘y =’ number on the graph. Copy that, jump into whatever is aligning the graphic and change it into some meaningful value. I created a function for mine so I could reuse it in different places, making a separate equation for each width.

```csharp
private double scaledWidth(MainWindow.Player player)
{
	//y = 696.24e-0.007x

	//Player distance (Converted to centimetres)
	double distance = player.skeleton.Position.Z * 100;

	double width = 1112.5 * Math.Pow(Math.E, -0.006 * distance);

	return width;
}
```

So given the player’s Z position as X in the function it spits out a width for the function. In WPF supply a FrameworkObject a width or a height and it will scale it proportionally. Instant scaling. Sorted.

[1 metre]: ./1-metre.jpg
[2 metres]: ./2-metres.jpg
[3 metres]: ./3-metres.jpg
[excel exponential]: ./excel-exponential.png
[excel graph equation]: ./excel-graph-equation.png
[guitar overlay]: ./guitar-overlay.png
[photoshop pixel measure]: ./photoshop-pixel-measure.png
[moto]: https://web.archive.org/web/20120621084952/http://mattcrouch.net:80/moto/
[limb position snapshot github]: https://github.com/MattCrouch/Kinect-Limb-Position-Snapshot
