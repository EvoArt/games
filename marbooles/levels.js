// Every level, in order. What the codes mean is at the top of engine.js.
// on: the colours that start on. gates: "rb->v:nand" means red NAND blue lights violet, and a "?" is an empty socket.
// tray: the parts to place. chips: the gates to choose from. drops: which column each marble falls from, counting from 1.
// Most were found by tools/find.cjs. The tests check that each can be done and needs its whole tray.
const LEVELS = [
  { name: "Rolling", about: "Marbles fall. Ramps and pipes send them sideways.", levels: [
    { name: "First drop", drops: [2], tray: ">",
      say: "Drag the ramp onto the board so that the marble lands in the cup. Then drop it.", map: `
      .  .  .  .
      .  .  .  .
      .  .  .  .
      .  .  .  .
      .  .  U  .` },
    { name: "Round the block", drops: [3], tray: "> >",
      say: "Tap a ramp on the board to turn it round.", map: `
      .  .  .  .  .
      .  .  .  .  .
      .  .  #  .  .
      .  .  .  .  .
      .  .  .  .  .
      .  .  U  .  .` },
    { name: "Mind the gap", drops: [2], tray: "> =",
      say: "A pipe carries a marble sideways without letting it fall.", map: `
      .  .  .  .  .
      .  .  .  .  .
      .  .  #  .  .
      .  .  .  .  .
      .  .  .  U  .` },
    { name: "Squeeze through", drops: [4], tray: "> > > =", map: `
      .  .  .  .  .
      .  #  .  #  .
      .  .  .  .  #
      .  <  #  .  .
      .  .  .  #  .
      >  .  .  #  .
      .  .  .  U  .` },
    { name: "Zigzag", drops: [5], tray: "> > > =", map: `
      .  .  .  .  .
      #  .  .  .  #
      .  .  .  #  #
      .  .  >  .  .
      .  .  .  <  #
      #  #  .  .  U` },
    { name: "Crossroads", drops: [4, 5], tray: "> > +",
      say: "Two marbles, one after the other. A crossing lets them through sideways and downwards.", map: `
      .  .  .  .  .  .
      .  =  .  .  .  .
      .  .  #  .  #  .
      .  .  .  #  .  #
      >  .  .  .  .  .
      .  U2 .  .  .  .` },
  ] },
  { name: "Levers", about: "A lever switches everything in its own colour.", levels: [
    { name: "Open up", drops: [3], tray: "> >",
      say: "The lever switches red on when the marble passes. The red trapdoor is open while red is on.", map: `
      .  .  .  .  .
      .  .  .  .  .
      .  Lr .  .  .
      .  .  .  .  .
      .  .  Dr .  .
      .  #  U  #  .` },
    { name: "Which way?", drops: [1], tray: "> > >",
      say: "A flipper leans left while its colour is off, and right while it is on.", map: `
      .  .  .  .  .
      Lr .  .  .  .
      .  #  .  .  #
      .  .  .  .  .
      .  .  .  .  .
      .  .  .  .  .
      .  .  .  Fr .
      .  .  .  .  U` },
    { name: "Behind you", drops: [2], tray: "> > >", map: `
      .  .  .  .  .
      .  #  .  Lr .
      .  .  #  .  #
      .  .  .  .  .
      .  .  .  .  .
      .  #  .  Fr .
      .  .  #  U  .` },
    { name: "Lever, then flipper", drops: [1], tray: "> > =", map: `
      .  .  .  .  .
      Lr #  .  .  .
      .  .  .  .  .
      .  Fr .  .  .
      .  #  Dr #  .
      .  .  .  .  .
      .  .  #  .  U` },
    { name: "Your own lever", drops: [1], tray: "Lr > =",
      say: "This time you decide where the lever goes. Some trapdoors work the other way round, so look at how they start.", map: `
      .  .  .  .  .
      .  .  dr .  #
      .  .  .  .  .
      .  .  .  .  #
      .  .  .  .  .
      .  #  .  Dr .
      .  .  .  .  .
      .  .  .  U  .` },
    { name: "The shut bridge", drops: [1], tray: "Lr > =",
      say: "A marble can roll across a shut trapdoor.", map: `
      .  .  .  .  .
      .  dr .  #  .
      .  .  Dr .  .
      .  .  .  .  #
      .  .  .  .  .
      .  .  Fr .  Lr
      .  .  .  .  U` },
  ] },
  { name: "Two colours", about: "Red levers for red things, blue levers for blue things.", levels: [
    { name: "Red and blue", drops: [1], tray: "> > =",
      say: "Tap a light at any time to try it out and see what it moves.", map: `
      .  .  .  .  .
      .  .  Lb .  #
      .  .  .  .  .
      .  .  .  Dr .
      #  .  .  .  Db
      .  .  .  #  Lr
      .  .  .  .  .
      #  .  .  #  U` },
    { name: "Left alone", drops: [2], tray: "> > =", map: `
      .  .  .  .  .  .
      .  Lr .  .  #  .
      .  .  .  .  .  .
      #  .  .  #  .  .
      .  .  Db Fr .  .
      .  .  .  Lb .  .
      .  .  .  .  .  .
      .  .  .  .  .  U` },
    { name: "Blue first", drops: [2], tray: "> > >", map: `
      .  .  .  .  .  .
      .  .  .  .  .  .
      .  db .  .  .  .
      .  .  Dr Lb .  .
      .  .  .  .  .  .
      .  .  .  .  #  .
      .  .  .  Fb .  .
      .  .  #  U  #  #` },
    { name: "Both doors", drops: [4], tray: "> > =", on: "r", map: `
      .  .  .  .  .
      #  .  .  Dr .
      .  .  .  .  #
      #  .  .  Lr .
      .  #  .  Lb .
      .  .  .  .  .
      Db .  .  .  .
      U  #  .  .  .` },
  ] },
  { name: "More marbles", about: "The levers stay as the last marble left them.", levels: [
    { name: "After you", drops: [4, 4], tray: "> > =",
      say: "The first marble changes things for the second one.", map: `
      .  .  .  .  .
      .  .  .  .  Lr
      .  .  .  .  .
      .  .  Fr .  .
      .  .  .  .  .
      .  .  .  .  .
      .  U  #  U  .` },
    { name: "Two for one", drops: [2, 2, 2], tray: "Lr > >", map: `
      .  .  .  .  .  .
      .  .  .  .  .  .
      .  Fr .  .  .  .
      .  .  .  Dr .  .
      Lr .  .  .  .  .
      .  U2 #  .  U  .` },
    { name: "One each way", drops: [3, 3, 3], tray: "Lr >", map: `
      .  .  .  .  .
      .  Lr .  #  .
      .  .  .  .  #
      .  .  .  .  .
      .  .  .  .  .
      .  Fr .  .  .
      U2 .  U  .  .` },
    { name: "Tippers", drops: [2, 2, 2], tray: "> >",
      say: "A tipper tips over after each marble, so the next one goes the other way.", map: `
      .  .  .  .  .
      #  .  Lr .  .
      #  .  .  .  .
      .  .  #  #  .
      .  Fr .  .  .
      .  T< T> .  .
      U  U  .  U  .` },
    { name: "Every other one", drops: [5, 5, 5], tray: "> > =", map: `
      .  .  .  .  .
      .  #  .  #  .
      .  .  Lr .  .
      .  .  .  .  .
      .  T> Dr .  .
      U  .  U2 .  .` },
    { name: "Third time lucky", drops: [5, 5, 5], tray: "> > =", map: `
      .  .  .  .  .
      .  .  Lr .  .
      .  .  .  .  .
      .  .  #  .  .
      #  .  .  Fr .
      .  .  U  .  U2` },
    { name: "Long way round", drops: [1, 1, 1], tray: "> > =", map: `
      .  .  .  .  .  .
      .  T> .  .  .  #
      .  .  #  .  .  .
      .  .  .  .  T< #
      Lr .  .  .  Fr .
      U  .  .  U  .  U` },
  ] },
  { name: "Turning pipes", about: "Some pipes have a button inside, and some of them turn.", levels: [
    { name: "Push the button", drops: [1], tray: "Br >",
      say: "A pipe with a button inside works like a lever. The marble presses the button on its way through.", map: `
      .  .  .  .  .
      .  .  .  .  .
      .  Br .  .  .
      .  .  .  .  #
      #  .  Fr .  .
      .  .  .  #  .
      .  #  .  .  U` },
    { name: "Up or down", drops: [1], tray: "> > =",
      say: "This pipe has no button. It stands upright while its colour is one way, and lies flat while it is the other.", map: `
      .  .  .  .  .
      .  .  #  .  .
      .  .  Lr .  .
      .  #  .  #  .
      #  .  .  sr .
      .  .  .  .  .
      .  .  .  .  U` },
    { name: "Caught in the middle", drops: [1], tray: "> =",
      say: "The button in the middle turns the pipe while the marble is still inside.", map: `
      .     .     .     .     .
      .     .     .     .     .
      .     .     Sr*r> .     .
      .     #     .     .     .
      .     #     .     .     .
      .     #     U     #     .` },
    { name: "Swing out", drops: [1], tray: "Sr*r> >",
      say: "An upright pipe swings the marble out sideways. Tap your pipe to choose which end swings down.", map: `
      .     .     .     .     .
      .     Dr    .     .     .
      .     #     .     #     .
      .     .     .     .     .
      .     .     .     .     .
      .     .     sr*r> .     .
      .     #     .     .     U` },
    { name: "Tip and roll", drops: [4], tray: "> > =", map: `
      .     .     .     .     .
      .     .     .     .     .
      .     .     Dr    .     .
      .     .     .     #     .
      .     sr*r> .     .     .
      #     .     .     .     .
      U     .     .     .     .` },
    { name: "Which end?", drops: [5], tray: "> >",
      say: "A button at one end. Go in past it and you are caught as the pipe turns. Come out past it and you get away first.", map: `
      .     .     .     .     .
      .     .     Sr-r< .     .
      .     .     .     #     .
      .     .     .     .     .
      .     Sr*r> .     #     .
      .     .     U     #     #` },
    { name: "Early or late", drops: [1], tray: "Sr-r> >", map: `
      .     .     .     .     .
      .     #     .     .     .
      .     .     Sr*r> Sr-r< .
      .     .     .     .     .
      .     #     .     .     .
      #     .     .     .     .
      .     .     .     U     .` },
    { name: "Turned for the next one", drops: [1, 1, 1], tray: "> > =",
      say: "The pipe stays the way the last marble left it.", map: `
      .     .     .     .     .
      .     .     .     .     .
      .     .     .     .     .
      .     .     .     .     .
      .     Dr    .     Sr-r< .
      .     .     #     .     .
      .     U2    U     .     .` },
    { name: "You turn mine", drops: [2, 2], tray: "> >",
      say: "A button can turn a pipe of a different colour.", map: `
      .     .     .     .     .     .
      .     .     Dr    Lb    .     .
      .     .     .     .     .     .
      .     .     Sb*r< #     .     .
      .     #     .     .     .     #
      .     .     .     .     .     .
      .     .     U2    .     .     .` },
    { name: "Three in a row", drops: [1, 1, 1], tray: "> > =", map: `
      .     .     .     .     .
      .     .     Fr    .     .
      .     .     .     .     .
      .     .     .     .     .
      Sr*r< .     #     .     .
      .     .     #     .     .
      U     .     .     U2    .` },
  ] },
  { name: "The master lever", about: "One lever that switches every colour at once.", levels: [
    { name: "All change", drops: [3], tray: "> >", on: "b",
      say: "The lever with four colours on its knob switches every colour at once. What was on goes off, and what was off comes on.", map: `
      .  .  .  .  .
      .  .  .  #  .
      .  .  #  .  .
      .  Fb db .  .
      .  .  .  M  .
      .  .  .  Dr .
      .  .  U  .  .` },
    { name: "Upside down", drops: [4], tray: "> >", map: `
      .  .  .  .  .
      .  .  #  M  .
      .  #  .  .  #
      .  .  #  .  .
      .  #  .  Fb .
      .  .  Dr db .
      .  .  .  .  .
      .  U  .  .  .` },
    { name: "Two masters", drops: [4, 4], tray: "M >", on: "b", map: `
      .  .  .  .  .
      .  .  .  #  .
      .  .  Fb Dr .
      .  .  .  .  #
      .  .  .  .  .
      .  Lr .  .  .
      .  U  #  U  .` },
    { name: "Undo it", drops: [5], tray: "> > =", on: "r", map: `
      .  .  .  .  .
      #  .  .  .  .
      .  .  .  .  Dr
      .  .  .  #  M
      .  #  .  .  .
      #  .  .  db Fb
      .  .  #  .  U` },
    { name: "One then all", drops: [5], tray: "> > >", on: "r", map: `
      .  .  .  .  .
      .  .  .  Lr #
      .  .  .  M  .
      .  #  .  Db .
      #  .  .  .  .
      .  .  Dr #  .
      .  .  .  .  .
      .  U  #  .  .` },
    { name: "Everybody swap", drops: [4, 4], tray: "M > >", on: "r", map: `
      .  .  .  .  .  .
      .  .  .  .  .  .
      .  .  #  .  #  .
      .  .  Lr Fb Dr .
      .  .  .  #  .  .
      U  .  .  .  U  .` },
    { name: "There and back", drops: [2, 2], tray: "M > >", map: `
      .  .  .  .  .
      .  Fr .  .  #
      Db .  .  .  .
      .  #  .  #  .
      Fb .  .  .  .
      .  .  U  U  .` },
  ] },
  { name: "Locked levers", about: "These only work while another colour is on.", levels: [
    { name: "The key is blue", drops: [3], tray: "> > >",
      say: "The padlock on this lever opens while blue is on. Until then the lever does nothing.", map: `
      .    .    .    .    .
      #    #    .    Lb   .
      .    .    Lr&b .    .
      .    .    .    .    .
      .    #    .    db   Fr
      .    .    #    #    .
      .    .    .    .    U` },
    { name: "Order matters", drops: [3], tray: "> > =", map: `
      .    .    .    .    .
      .    #    .    .    .
      Lb   .    .    .    .
      Lr&b .    .    .    .
      .    .    #    #    #
      #    Dr   .    .    .
      .    U    .    .    .` },
    { name: "Keep it blue", drops: [4], tray: "> > =", on: "b", map: `
      .    .    .    .    .
      .    .    .    .    .
      .    #    .    Lr&b .
      .    .    .    Lb   .
      .    #    #    .    #
      #    .    Dr   .    .
      U    .    .    .    .` },
    { name: "Make your own key", drops: [3], tray: "Lb >", map: `
      .    .    .    .    .
      .    Lr&b #    .    .
      .    Dr   .    .    .
      .    .    .    .    #
      #    .    .    .    #
      .    Lb   .    #    .
      .    .    .    .    .
      .    U    .    .    .` },
    { name: "Around the houses", drops: [5], tray: "> > =", map: `
      .    .    .    .    .    .
      .    .    .    Dr   .    #
      .    .    Lb   .    #    .
      .    .    .    .    .    .
      .    .    .    .    .    .
      .    .    .    .    .    #
      .    .    .    db   .    Lr&b
      .    .    .    .    .    U` },
    { name: "Locked out", drops: [2], tray: "> >", map: `
      .    .    .    .    .    .
      .    Fb   .    .    .    .
      .    M    .    .    .    .
      .    .    .    #    .    .
      Dr   .    .    #    .    .
      Lr&b #    .    .    .    .
      U    .    .    .    .    #` },
    { name: "Second marble", drops: [5, 5], tray: "> > >", on: "b", map: `
      .    .    .    .    .    .
      .    .    .    M    .    .
      .    .    .    .    #    .
      #    Lr&b Fb   Dr   .    .
      .    .    .    .    .    .
      .    .    .    #    .    .
      #    U    .    U    .    .` },
  ] },
  { name: "Not, and, or", about: "Logic gates look at some lights and decide another.", levels: [
    { name: "Opposites", drops: [1], tray: "> >", gates: ["r->g:not"],
      say: "Green has no lever. A NOT gate makes it the opposite of red. Tap the gate to see how it works.", map: `
      .  .  .  .  .
      .  Dr .  #  .
      .  .  .  .  .
      .  .  Lr .  .
      #  .  .  #  .
      .  Fg .  .  .
      .  .  .  #  .
      U  .  .  .  .` },
    { name: "Not now", drops: [1], tray: "> > =", gates: ["r->g:not"], map: `
      .  .  .  .  .  .
      Lr .  .  .  #  .
      .  Dg .  .  .  .
      .  .  .  .  .  #
      .  .  Lr .  .  #
      .  .  .  Dr .  .
      .  .  .  #  .  U` },
    { name: "Both, please", drops: [1], tray: "> > >", gates: ["rb->v:and"],
      say: "An AND gate lights violet only when red and blue are both on.", map: `
      .  .  .  .  .
      Lr .  #  .  .
      Lb .  .  .  .
      .  Dv .  #  .
      .  .  .  .  .
      .  .  Fr .  .
      .  .  .  .  U` },
    { name: "And then", drops: [1], tray: "> > =", gates: ["rb->v:and"], map: `
      .  .  .  .  .
      Lr .  .  .  .
      .  Lb .  .  .
      .  .  .  .  .
      .  Fv .  #  .
      #  .  .  .  .
      .  .  .  #  U` },
    { name: "Either will do", drops: [6], tray: "> >", gates: ["rb->v:or"],
      say: "An OR gate lights violet when red or blue is on, or both.", map: `
      .  .  .  .  .  .
      .  .  .  .  .  Lr
      .  .  .  Dv dv .
      .  .  .  Lb .  .
      .  .  .  .  .  .
      #  .  .  #  .  .
      .  .  .  .  .  .
      .  .  U  .  .  .` },
    { name: "Or else", drops: [5], tray: "> > =", gates: ["rb->v:or"], map: `
      .  .  .  .  .
      .  .  .  .  Lr
      .  .  .  .  Dv
      .  .  .  .  .
      #  .  #  .  .
      .  Lb dv .  .
      U  .  .  .  #` },
    { name: "A spare lever", drops: [1], tray: "Lb > >", on: "b", gates: ["rb->v:or"], map: `
      .  .  .  .  .  .
      Lr #  #  .  .  #
      .  .  .  .  .  #
      .  .  Db Lb .  .
      .  #  .  .  .  .
      .  .  .  Fv .  .
      .  .  .  .  U  .` },
  ] },
  { name: "Nand, nor and xor", about: "The clever ones. You could build a whole computer out of nothing but NAND gates.", levels: [
    { name: "Not both", drops: [4], tray: "> >", gates: ["rb->v:nand"],
      say: "A NAND gate is an AND gate turned upside down. Violet is on unless red and blue are both on.", map: `
      .  .  .  .  .
      .  .  .  Lr .
      .  .  #  .  #
      .  #  Dr .  .
      .  #  Lb .  .
      .  Dv .  #  .
      U  .  .  .  .` },
    { name: "Nand bridge", drops: [5], tray: "> > >", on: "r", gates: ["rb->v:nand"], map: `
      .  .  .  .  .
      #  .  .  #  Lb
      .  .  .  .  .
      .  .  dv .  .
      Lr Dv .  .  .
      .  #  .  #  .
      U  .  .  .  .` },
    { name: "Neither", drops: [6], tray: "> > =", gates: ["rb->v:nor"],
      say: "A NOR gate lights violet only while red and blue are both off.", map: `
      .  .  .  .  .  .
      .  .  #  Lr .  .
      .  .  .  Fv .  .
      .  .  Lb .  .  .
      .  .  .  .  .  .
      .  .  .  .  .  .
      .  Dv .  #  .  .
      U  .  .  .  .  .` },
    { name: "Odd one out", drops: [4, 4], tray: "> >", on: "r", gates: ["rb->v:xor"],
      say: "An XOR gate lights violet when exactly one of red and blue is on.", map: `
      .  .  .  .  .
      .  .  #  .  .
      #  .  Lb Fv .
      .  .  .  .  Lr
      .  Dv #  .  .
      .  .  .  .  .
      U  .  .  .  U` },
    { name: "Same or different", drops: [5, 5], tray: "> > >", gates: ["rb->v:xor"], map: `
      .  .  .  .  .  .
      .  .  .  .  .  #
      .  .  .  Dv .  .
      .  .  .  Lb .  .
      .  .  .  .  Lr .
      .  .  .  .  .  .
      .  .  .  U  U  .` },
    { name: "Exclusive", drops: [2, 2], tray: "> > =", on: "b", gates: ["rb->v:xor"], map: `
      .  .  .  .  .
      .  Dv .  .  .
      .  Lb .  Lr .
      .  .  .  .  .
      .  .  .  .  .
      #  .  .  .  .
      .  U  .  U  .` },
    { name: "Master and gate", drops: [3, 3], tray: "> > =", on: "rb", gates: ["rb->v:and"],
      say: "The master lever switches red and blue. The gate then works out violet again.", map: `
      .  .  .  .  .
      .  Lb .  .  .
      .  .  .  #  .
      #  .  Dr .  .
      .  .  .  .  .
      M  .  Fv .  .
      U  #  .  U  .` },
  ] },
  { name: "Will it turn?", about: "The button always works. The pipe only turns if the gates agree.", levels: [
    { name: "Not this time", drops: [1, 1], tray: "> > =", gates: ["rb->v:and"],
      say: "The button switches red, but the pipe runs on violet. It only turns if the gate changes its mind.", map: `
      .     .     .     .     .
      .     .     .     .     .
      Lb    .     .     .     .
      .     .     .     .     .
      .     .     Sv*r> Br    .
      .     #     .     U     U` },
    { name: "Turned away", drops: [2, 2], tray: "> > >", on: "r", gates: ["rb->v:and"], map: `
      .     .     .     .     .     .
      .     .     .     .     .     .
      .     sv*r> .     .     .     .
      #     .     .     .     .     .
      .     Lb    .     .     .     .
      .     U     .     .     .     U` },
    { name: "First yes, then no", drops: [3, 3], tray: "> > >", gates: ["rb->v:nand"], map: `
      .     .     .     .     .
      .     Lb    #     .     .
      .     .     .     #     .
      #     .     .     .     .
      .     .     sv*r> .     #
      .     .     U     .     U` },
    { name: "Holding still", drops: [4, 4], tray: "> >", on: "rb", gates: ["rb->v:nor"], map: `
      .     .     .     .     .
      .     .     .     .     .
      .     .     #     .     .
      .     .     #     Lb    .
      #     .     .     sv*r> .
      .     .     .     .     .
      .     U     .     .     U` },
    { name: "Always turning", drops: [1, 1], tray: "> > =", on: "r", gates: ["rb->v:xor"],
      say: "With XOR, one switch always makes a difference. So this pipe turns every time.", map: `
      .     .     .     .     .     .
      #     Sv*r> .     .     .     .
      .     .     .     .     .     .
      .     .     .     .     .     .
      .     .     .     Lb    .     .
      .     .     .     .     U2    .` },
    { name: "Slip past", drops: [3, 3], tray: "> > =", on: "b", gates: ["rb->v:and"], map: `
      .     .     .     .     .     .
      .     sv*r> .     .     .     #
      .     .     .     .     .     .
      #     .     .     .     .     .
      .     .     .     Lb    .     .
      .     U     U     .     .     .` },
    { name: "Three visits", drops: [2, 2, 2], tray: "> > >", on: "b", gates: ["rb->v:nand"], map: `
      .     .     .     .     .
      .     .     .     .     .
      .     .     sv*r> .     #
      .     Lb    .     .     .
      .     .     .     .     #
      .     U     .     .     U2` },
    { name: "Nand carousel", drops: [2, 2, 2], tray: "> > =", gates: ["rb->v:nand"], map: `
      .     .     .     .     .     .
      .     .     #     Lb    .     .
      .     .     .     .     .     .
      .     .     .     .     .     #
      .     .     Sv*r> .     .     .
      #     .     U     U2    .     .` },
  ] },
  { name: "Pick the gate", about: "Now you choose which gate goes in.", levels: [
    { name: "An empty socket", drops: [5, 5], tray: "> >", gates: ["rb->v:?"], chips: "and nor",
      say: "Tap the empty socket to fit a gate. Tap again for the next one.", map: `
      .  .  .  .  .
      .  .  .  .  #
      .  .  Lr #  .
      .  .  .  .  .
      .  .  Fv Lb .
      .  U  .  U  .` },
    { name: "Three to try", drops: [2, 2], tray: "> >", on: "rb", gates: ["rb->v:?"], chips: "nand xor or", map: `
      .  .  .  .  .
      .  .  .  #  .
      .  .  .  .  .
      .  Lb .  .  .
      .  .  Dv .  .
      .  .  .  Lr .
      .  .  U  .  U` },
    { name: "And or nand", drops: [4, 4], tray: "> > =", on: "r", gates: ["rb->v:?"], chips: "and nand", map: `
      .  .  .  .  .
      .  .  .  .  .
      .  Lr #  .  .
      .  Fv .  #  .
      .  .  .  .  .
      Lb .  .  .  .
      .  U  U  .  .` },
    { name: "Lever and gate", drops: [1, 1], tray: "Lr >", on: "r", gates: ["rb->v:?"], chips: "and nand", map: `
      .  .  .  .  .
      #  .  .  .  .
      .  Lr .  .  .
      .  Fv Lb .  .
      .  .  .  .  .
      Dv .  .  .  .
      U  .  U  .  .` },
    { name: "Two sockets", drops: [1, 1], tray: "> =", gates: ["rb->g:?", "rb->v:?"], chips: "nand xor",
      say: "Two gates to fit this time, both watching red and blue.", map: `
      .  .  .  .  .  .
      #  .  .  #  .  .
      .  .  .  .  #  .
      .  Fv .  #  .  .
      .  .  Lb .  .  #
      .  Lr Fg .  .  .
      .  U  .  .  U  .` },
    { name: "Three into two", drops: [4, 4], tray: ">", gates: ["rb->g:?", "rb->v:?"], chips: "and nand xor", map: `
      .  .  .  .  .  .
      .  .  #  .  .  .
      .  .  .  Lr .  .
      .  .  #  Fv .  .
      .  .  .  .  Fg .
      #  #  .  Lb .  .
      .  .  U  .  #  U` },
    { name: "Master of gates", drops: [2, 2], tray: "> >", on: "b", gates: ["rb->g:?", "rb->v:?"], chips: "nand xor", map: `
      .  .  .  .  .  .
      .  .  .  .  .  .
      .  .  dv Dg .  .
      .  .  .  .  .  .
      .  .  .  Fv .  #
      .  .  M  .  Lb .
      .  #  .  U  U  .` },
  ] },
  { name: "Tunnels", about: "In at one, out at the other. Then everything at once.", levels: [
    { name: "Down the hole", drops: [3], tray: "> > =",
      say: "A marble that goes into a tunnel drops out of its twin.", map: `
      O1 .  .  .  .
      .  #  .  #  .
      .  .  #  Lr .
      .  #  #  Fr Dr
      .  .  .  .  O1
      .  .  .  .  .
      U  .  .  .  .` },
    { name: "Round again", drops: [3], tray: "> >", map: `
      .  .  .  .  .  .
      .  O1 .  .  .  .
      .  .  .  .  .  .
      .  Lb Lr #  .  #
      .  .  .  .  #  .
      .  O1 Fb Dr #  .
      .  .  .  .  U  .` },
    { name: "Short cut", drops: [2], tray: "> >", on: "r", map: `
      .  .  .  .  .
      Lb Fb .  .  .
      .  O1 .  .  .
      Lr .  #  .  .
      O1 .  Dr .  #
      #  .  .  .  U` },
    { name: "Twice as far", drops: [1], tray: "> > =", on: "r", map: `
      .  .  .  .  .
      Lb .  .  .  #
      .  .  .  O1 #
      Lr #  #  .  .
      .  Dr .  .  Fb
      .  .  .  O1 U` },
    { name: "Tunnel and gate", drops: [4], tray: "Lr >", on: "r", gates: ["rb->v:and"], map: `
      .  .  .  .  .  O1
      #  .  Fr .  .  .
      .  .  .  #  .  .
      .  .  .  .  .  .
      .  Lr .  .  .  Lb
      .  O1 .  #  .  Dv
      .  .  #  #  .  U` },
    { name: "Mastermind", drops: [6], tray: "M >", on: "b", gates: ["rb->v:and"], map: `
      .  .  .  .  .  .
      .  .  .  .  Db .
      .  .  .  .  .  .
      .  O1 .  Lb #  .
      #  Fv .  O1 .  .
      .  .  Lr .  .  .
      #  .  U  .  .  .` },
    { name: "Gate into gate", drops: [5], tray: "> > =", on: "r", gates: ["rb->g:or", "gb->v:xor"],
      say: "Here one gate feeds the next. Green goes into the second gate and helps to decide violet.", map: `
      .  .  .  .  .  .
      .  .  .  .  Dv .
      #  .  .  #  .  .
      .  .  .  Lr .  .
      Lb .  Dg .  .  .
      .  .  .  .  .  .
      .  .  #  .  .  .
      U  .  .  .  .  #` },
  ] },
  { name: "Teamwork", about: "The first marble has to get home and leave a way through for the next.", levels: [
    { name: "Hold the door", drops: [5, 1], tray: "> > =",
      say: "On its own, the second marble would never make it. The first one has to open the way.", map: `
      .  .  .  .  .
      Fr .  .  .  .
      .  .  .  .  Lr
      .  Dr .  #  .
      #  .  .  dr .
      .  .  #  #  .
      U2 .  .  .  #` },
    { name: "Leave it open", drops: [3, 1], tray: "Lb > >", map: `
      .  .  .  .  .  .
      .  .  .  .  Lr .
      .  .  .  .  Db .
      .  .  .  .  .  .
      .  .  #  .  .  .
      Fr M  .  .  .  .
      #  .  .  .  .  .
      .  U  .  .  U  .` },
    { name: "Swap everything", drops: [1, 6], tray: "> > > =", map: `
      .  .  .  .  .  .
      .  .  #  #  .  Lr
      M  .  .  .  .  .
      .  .  .  .  .  Fr
      .  .  .  Db #  .
      .  #  .  .  #  .
      .  U2 .  .  .  .` },
    { name: "Turn it for me", drops: [4, 2], tray: "> > =", map: `
      .     .     .     .     .
      .     .     .     .     .
      .     Lr    .     Sr-b> .
      .     .     .     .     #
      #     .     .     .     .
      .     .     .     .     #
      .     Db    .     .     #
      #     U2    .     .     .` },
    { name: "Pipe down", drops: [5, 4], tray: "Sr*r> > >", map: `
      .     .     .     .     .
      .     .     .     Dr    .
      #     .     Lr    .     .
      .     Sr-r> .     .     .
      .     .     .     .     .
      .     #     #     .     .
      U     .     .     U     .` },
    { name: "Passing place", drops: [1, 5], tray: "Sr*r> > >", map: `
      .     .     .     .     .     .
      .     .     .     .     .     .
      .     .     .     .     Sb-r< .
      .     .     #     .     .     #
      .     .     .     .     .     .
      .     .     .     Sr*b> .     .
      Lb    .     .     .     .     .
      U2    .     #     .     .     #` },
    { name: "Way through", drops: [1, 2], tray: "Sr-r> > >", map: `
      .     .     .     .     .
      Lb    .     .     .     .
      Db    .     .     #     .
      .     .     .     .     .
      sr    .     .     .     .
      .     Sr-r> .     .     .
      .     .     #     #     .
      .     .     .     U2    .` },
    { name: "Gatekeepers", drops: [1, 5], tray: "> > =", gates: ["rb->v:nand"], map: `
      .     .     .     .     .     .
      .     .     #     #     .     #
      Sv*b< .     .     .     Lr    .
      .     .     .     .     .     .
      .     .     .     #     .     .
      .     Dv    .     .     .     .
      U2    .     .     .     .     .` },
    { name: "Neither nor", drops: [1, 6], tray: "> > > =", gates: ["rb->v:nor"], map: `
      .     .     .     .     .     .
      .     .     .     .     #     .
      .     .     .     .     .     .
      .     .     .     .     .     .
      Lb    .     #     .     .     #
      .     #     Fv    Sv-r< .     .
      .     .     U2    .     .     #` },
    { name: "Relay", drops: [6, 2, 5], tray: "> > =", on: "b",
      say: "Three marbles, and each one needs the ones before it.", map: `
      .    .    .    .    .    .
      .    Lb   .    .    .    .
      .    .    .    .    Dr   .
      .    Fr   .    .    .    .
      #    .    #    Lr&b .    .
      .    .    .    .    .    .
      .    .    U2   .    U    .` },
    { name: "The grand run", drops: [5, 4, 1], tray: "> > =", on: "b", map: `
      .     .     .     .     .     .
      Fr    .     #     Sr*r> .     #
      .     .     .     .     .     .
      .     #     Lr    .     .     .
      .     .     .     .     .     .
      .     .     .     .     .     .
      U     .     U2    .     .     .` },
  ] },
]
const DEMO = 'Three in a row' // the one that plays itself on the front page
if (typeof module !== 'undefined') module.exports = LEVELS
else { window.LEVELS = LEVELS; window.DEMO = DEMO }
