---
layout: layouts/post.njk
title: "Having fun with CSS, Tetris and Piano"
description: "PianoTetris: the joy of building something for fun in 2026"
date: 2026-12-17
open_graph:
  illustration: "piano-tetris.png"
---

It's December 2026 and I took some time to have fun with CSS and two other things I like: piano and Tetris!

The result is PianoTetris (ha): you play Korobeiniki (the Russian folk song everyone knows as "the Tetris music") on a piano, and every note is a falling piece. When you play the right note, the piece drops into the best spot. If you play the wrong one, it cracks and lands somewhere terrible. Let the stack reach the top and the whole screen explodes.

<img src="piano-tetris.gif" width="300" height="209" loading="lazy" alt="PianoTetris gameplay: playing the notes on the on-screen piano drops the falling Tetris pieces into place">

- [Play it here](https://amandavilela.me/pianotetris/)
- [Source on GitHub](https://github.com/amandavilela/pianotetris)

## <a href="#it-started-as-a-404-page" id="it-started-as-a-404-page">It started as a 404 page</a>

The first version was meant to be a little easter egg on my site's 404 page. Then it kept growing: a real two-octave piano, a speed setting, a "play the melody" button so you can learn the song first, English and Portuguese, share buttons. At some point it stopped being a 404 page and became its own tiny game.

## <a href="#a-playground-for-css" id="a-playground-for-css">A playground for CSS</a>

Most of what you see is CSS. JS keeps the game state and makes decisions, and the rest is the browser doing its thing:

- The well is a CSS grid of 180 cells, and the falling piece is four blocks positioned with custom properties.
- The falling piece's color travels: it also paints the note you're supposed to play and the matching key on the piano, so your eyes connect what falls with what you play.
- The language picker shows flags using the new customizable `<select>`. In browsers that don't support it yet, it's just a regular select.
- Light and dark mode come from `light-dark()`, and the game-over explosion is just transitions with random directions set from JavaScript.

## <a href="#the-piano-part" id="the-piano-part">The piano part</a>

A computer keyboard isn't a piano, so I spent more time than I'd like to admit deciding which key plays which note. (I went with two octaves because I want to add other songs later. Yes, premature optimization 😅)

The whole melody sits on the home row, A to K, so your fingers can just rest there. It reads the physical position of the key (`KeyboardEvent.code`) instead of the character it types, so it works the same on US, Brazilian, or French keyboards.

## <a href="#the-tetris-part" id="the-tetris-part">The Tetris part</a>

You never move or rotate the pieces. The game tries every possible position, scores each one with [a classic Tetris heuristic (height, holes, bumpiness, cleared lines)](https://codemyroad.wordpress.com/2013/04/14/tetris-ai-the-near-perfect-player/), and puts the piece in the best spot if you got the note right. If you got it wrong, it picks one of the worst spots on purpose.

## <a href="#its-imperfect-and-thats-fine" id="its-imperfect-and-thats-fine">It's imperfect, and that's fine</a>

- The notes have no rhythm: you can take as long as you want, as long as the piece hasn't landed.
- The four lowest black keys have no keyboard shortcut (yeah, I need to revisit the keyboard-vs-piano decision).
- Link previews are always in English (translations are applied with JS based on the browser language, so crawlers only see the English version).
- I haven't tested everything on every phone.

I could keep polishing forever, but I'm happy with it (for now).

## <a href="#using-ai-on-side-projects" id="using-ai-on-side-projects">Using AI on side projects</a>

2026 brought so many AI launches that facilitate building software, and at the same time, I heard a lot of developers saying that AI took the fun out of development.

My 2 cents: I've always been a lazy programmer. Now I get to do just the fun parts and let AI handle the rest. On PianoTetris, I came up with the idea and wrote the first draft, the CSS, and the piano and Tetris logic. AI helped me refine the logic, handle internationalization, set up the build and write some docs.

## <a href="#build-something-useless" id="build-something-useless">Build something useless</a>

Some things are worth making just because they're fun, and you almost always learn something along the way. So if you have an idea and some free time this holiday, build something useless. Mix things you like and let it grow toward whatever part looks most interesting to you. Share it with the world, just because.

And if you play [PianoTetris](https://amandavilela.me/pianotetris/), tell me how far you got before the screen exploded.

Thanks for reading, wish you happy holidays and an amazing 2027! ✨
