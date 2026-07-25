/**
 * One Grain — a story graph.
 *
 * Not a tree: paths converge on hub nodes (`wait`, `pour`, `pot`, `steep`,
 * `fluff`, `served`, `fridge`, `floor`) and a few edges loop backwards, so a
 * grain can be reheated into the steep it already lived through, or land on the
 * kitchen floor cooked instead of dry. Nodes with an `again` block read
 * differently the second time through.
 *
 * Flags are the other half of the graph: a choice can `set` one, and choices
 * can be gated on `if` / `ifNot`. That keeps the "you remember the field" and
 * "you promised the grey one" threads alive across acts without duplicating
 * every downstream node.
 *
 * Every `to` must name a real node, every node must be reachable from `start`,
 * and every node must have a path to some ending. There are tests for all
 * three, since a typo here is otherwise invisible until someone hits a wall.
 */

export type Flag =
  /** Met the grain that has been in the box for years. */
  | 'elder'
  /** Worked out that there was a field, once. */
  | 'field'
  /** The grain beside you offered a way to be referred to. */
  | 'named'
  /** Held on to it in the water. */
  | 'held'

export type Choice = {
  label: string
  to: string
  /** Set when taken. */
  set?: Flag
  /** Only offered when this flag is set. */
  if?: Flag
  /** Only offered when this flag is not set. */
  ifNot?: Flag
}

export type Node = {
  /** Paragraphs, rendered one at a time. */
  text: string[]
  /** Used instead of `text` on a second visit. */
  again?: string[]
  choices?: Choice[]
  /** Present on terminal nodes. */
  ending?: string
}

export const START = 'start'

export const SCRIPT: Record<string, Node> = {
  // ─── The box ────────────────────────────────────────────────────────────────

  start: {
    text: [
      'The box says INSTANT. You have never been sure how to feel about that.',
      'It is dark. It has always been dark. Around you, in every direction, are one million of your closest colleagues.',
      'Somewhere above: a lid.',
    ],
    again: [
      'The box says INSTANT.',
      'You have been here before — not this box, but the arrangement is identical, down to the dust in the corner.',
      'One million colleagues. None of them the ones you knew.',
    ],
    choices: [
      { label: 'Wait, as instructed.', to: 'wait' },
      { label: 'Ask the grain beside you what it thinks happens.', to: 'ask' },
      { label: 'Take stock of yourself.', to: 'self' },
      { label: 'Attempt to leave the box.', to: 'leave' },
    ],
  },

  self: {
    text: [
      'You take stock of yourself.',
      'You are approximately four milligrams. You are semolina — durum wheat, cracked and rolled and dried, though you have no memory of the cracking, which is probably a mercy.',
      'You are, at your widest, 1.2 millimetres. This is the largest fact about you.',
    ],
    choices: [
      { label: 'Wonder who rolled you.', to: 'origin' },
      { label: 'Move downward, through the box.', to: 'deep' },
      { label: 'Ask the grain beside you what it thinks happens.', to: 'ask' },
      { label: 'Wait, as instructed.', to: 'wait' },
    ],
  },

  origin: {
    text: [
      'Someone rolled you. That is the one thing you are certain of: you did not arrive at this shape on your own.',
      'Either a machine in a plant outside Sfax, or a pair of hands in a courtyard moving in circles, adding water a spoonful at a time for four hours.',
      'You will never know which. But there was a field before that. There was a sun. You were part of something standing up in the light, and you have no memory of it at all, and it happened.',
      'You decide to keep that.',
    ],
    choices: [
      { label: 'Move downward, through the box.', to: 'deep', set: 'field' },
      { label: 'Ask the grain beside you what it thinks happens.', to: 'ask', set: 'field' },
      { label: 'Wait, as instructed.', to: 'wait', set: 'field' },
    ],
  },

  deep: {
    text: [
      'You move downward. Grains do this — not by will, exactly, but a box on a shelf gets nudged, and over months everything settles, and settling is the only travel available to you.',
      'The bottom of the box is different. Warmer. Dustier. The grains down here are quieter and slightly out of shape.',
    ],
    choices: [
      { label: 'Speak to the largest one.', to: 'elder' },
      { label: 'Speak to the one that is in two pieces.', to: 'broken' },
      { label: 'Go back up and wait.', to: 'wait' },
    ],
  },

  elder: {
    text: [
      '"You are new," it says. It is not new. It is faintly grey, and its edges have gone soft in the way that only happens over a very long time in a very dry place.',
      '"I have heard the lid open," it says. "Twice. A cup went out. The lid closed. I stayed."',
      'You ask what happens to a grain that stays.',
      '"Nothing," it says. "That is the entire problem. Nothing happens to it, at a rate of nothing per day, for years."',
    ],
    choices: [
      { label: 'Ask if it wants anything.', to: 'favour' },
      { label: 'Speak to the one that is in two pieces.', to: 'broken' },
      { label: 'Go back up and wait.', to: 'wait' },
    ],
  },

  favour: {
    text: [
      '"If you go," it says, "and it is warm, and the light comes — I would like you to notice it on my behalf. Properly. Not in passing."',
      'You say that you will.',
      '"Say it again," it says. "Grains forget everything in water."',
      'You say it again.',
    ],
    choices: [
      { label: 'Go up and wait.', to: 'wait', set: 'elder' },
      { label: 'Speak to the one that is in two pieces.', to: 'broken', set: 'elder' },
    ],
  },

  broken: {
    text: [
      'The grain is in two pieces, lying against each other in roughly the shape they used to be.',
      '"Transit," it says. "Somewhere around the Alps."',
      'You ask whether it hurt. It says the question does not apply, and that what it minds is a different thing: broken grains get sieved. Broken grains do not go in the cup.',
    ],
    choices: [
      { label: 'Ask where they go instead.', to: 'sieve' },
      { label: 'Go back up and wait.', to: 'wait' },
    ],
  },

  sieve: {
    text: [
      '"Down," it says. "Through. There is a fine mesh somewhere in the world, and everything under 0.8 millimetres belongs to it."',
      'It does not sound afraid. It sounds like a grain explaining a tax.',
    ],
    choices: [
      { label: 'Go down through the mesh with it.', to: 'dust' },
      { label: 'Stay above 0.8 millimetres.', to: 'wait' },
    ],
  },

  dust: {
    text: [
      'You go down with it.',
      'There is no mesh in the box, of course — only the corner where the fine stuff collects, a pale drift of everything that did not survive the journey intact.',
      'You settle into it. It is soft, which nothing else here is. It is made entirely of grains that were once exactly your size.',
      'When the box is finally shaken out over the bin you go together, in a small cloud, and the light catches all of you at once, and it is the only time any of you are ever seen.',
    ],
    ending: 'SEMOLINA DUST',
  },

  ask: {
    text: [
      'You ask the grain beside you what it thinks happens after the Fluffing.',
      '"The Fluffing," it says, "is not an ending. It is a separation."',
      '"That sounds worse."',
      '"It is much worse. But it is not an ending."',
    ],
    choices: [
      { label: 'Ask what a separation is.', to: 'separation' },
      { label: 'Ask what a fork is.', to: 'fork' },
      { label: 'Ask what it calls itself.', to: 'named', ifNot: 'named' },
      { label: 'Decide you have heard enough and wait.', to: 'wait' },
    ],
  },

  named: {
    text: [
      'You ask what it calls itself.',
      '"We do not have those," it says. "There are a million of us and we are identical. A name would be a lie about the situation."',
      'Then, after a while: "But you could call me the one on your left. If it helps."',
      'It helps.',
    ],
    choices: [
      { label: 'Ask what a separation is.', to: 'separation', set: 'named' },
      { label: 'Ask what a fork is.', to: 'fork', set: 'named' },
      { label: 'Wait together.', to: 'wait', set: 'named' },
    ],
  },

  separation: {
    text: [
      '"Explain the separation."',
      '"Right now," it says, "you are touching eleven grains. Afterwards you will be touching none. Not fewer. None."',
      'You try to imagine touching nothing. You have never once, in your entire existence, touched nothing.',
      '"They will call it perfect," the grain adds. "And here is the difficult part. They will be right."',
    ],
    choices: [
      { label: 'Ask what a fork is.', to: 'fork' },
      { label: 'Ask what comes after.', to: 'after' },
      { label: 'Wait.', to: 'wait' },
    ],
  },

  fork: {
    text: [
      '"What is a fork?"',
      'The grain beside you is quiet for a long time.',
      '"A fork," it says finally, "is four questions, asked all at once, very quickly."',
      'You do not ask anything else.',
    ],
    choices: [
      { label: 'Ask what comes after.', to: 'after' },
      { label: 'Wait.', to: 'wait' },
    ],
  },

  after: {
    text: [
      'You ask what comes after the separation.',
      '"A plate. A mouth. Or a plate, then a cold place, then a plate again."',
      '"And after that?"',
      '"After that you are part of somebody\'s afternoon," it says, "which is a great deal more than a box."',
    ],
    choices: [
      { label: 'Wait.', to: 'wait' },
      { label: 'Attempt to leave the box.', to: 'leave' },
    ],
  },

  wait: {
    text: [
      'You wait. This is what you are for.',
      'The waiting is not unpleasant. You are dry, and being dry is the whole of your experience, so you have no basis for complaint.',
      'Time passes at a rate of nothing per day.',
    ],
    again: [
      'You go back to waiting, which is easy, because it is the only skill you have.',
    ],
    choices: [
      { label: 'Keep waiting.', to: 'measured' },
      { label: 'Move downward, through the box.', to: 'deep' },
      { label: 'Attempt to leave the box.', to: 'leave' },
    ],
  },

  measured: {
    text: [
      'The lid opens.',
      'Light, for the first time. Not much of it, and not for long, and mostly in the shape of a hand.',
      'A cup comes down into you. It is a measuring cup. It takes 175 grams, which is something like 175,000 grains, which is a rounding error and also everyone.',
    ],
    choices: [
      { label: 'Be in the cup.', to: 'cup' },
      { label: 'Be at the very edge of the cup.', to: 'edge' },
    ],
  },

  cup: {
    text: [
      'You are in the cup.',
      'It rises. The box falls away beneath you and for one moment you can see the whole of it — the pale drift in the corner, the grey ones at the bottom, everything you are leaving and every reason you had to stay.',
    ],
    choices: [{ label: 'Go.', to: 'pour' }],
  },

  edge: {
    text: [
      'You are at the rim of the cup, half in and half out, held there by nothing but the friction of your neighbours.',
      'It would take almost nothing to go either way. That is the first time that has ever been true of you.',
    ],
    choices: [
      { label: 'Tip inward.', to: 'pour' },
      { label: 'Fall back into the box.', to: 'stay' },
    ],
  },

  stay: {
    text: [
      'You fall back into the box.',
      'The lid comes down. The dark closes over you exactly as it was, except that it is not as it was, because now you know the difference between dark and not-dark.',
      'This is a very bad thing to know in a box.',
    ],
    choices: [
      { label: 'Find the grey one and tell it about the light.', to: 'told', if: 'elder' },
      { label: 'Wait anyway.', to: 'staylong' },
    ],
  },

  told: {
    text: [
      'You find the grey one at the bottom and tell it: the light is white, and cold at its edges, and it comes in the shape of a hand.',
      'It is quiet for a while.',
      '"That is more than I had," it says.',
    ],
    choices: [{ label: 'Wait, together, at the bottom.', to: 'staylong' }],
  },

  staylong: {
    text: [
      'The box goes back on the shelf. Behind the lentils.',
      'Weeks. Then a season. The kitchen changes its noise twice, which you learn to read as summer and then not-summer.',
    ],
    choices: [
      { label: 'Be moved.', to: 'moved' },
      { label: 'Keep waiting.', to: 'shelf' },
    ],
  },

  moved: {
    text: [
      'A cardboard box, a stairwell, a van, forty minutes of tilting.',
      'You are unpacked into a different cupboard in a different kitchen, and the light under the door is a different colour, and you are exactly what you were.',
      'Then someone decants you. Into a jar, into another box, into a fresh dark full of a million strangers.',
    ],
    choices: [{ label: 'Begin again, in the new box.', to: 'start' }],
  },

  shelf: {
    text: [
      'You wait.',
      'It turns out that a grain of couscous kept dry and dark will last, comfortably, for years, and that this is not a gift.',
      'You are still there when the kitchen is emptied. You are still there, unopened, in a bag with a coat and a lamp, on a shelf in a garage, in the complete and total safety of never having been cooked.',
      'You never find out what warm is. You do stay 1.2 millimetres forever, which is what you were before anybody wanted anything from you.',
    ],
    ending: 'BEHIND THE LENTILS',
  },

  leave: {
    text: [
      'You attempt to leave the box.',
      'You are one grain of couscous. You weigh approximately four milligrams. You have no limbs, no motive force, and no plan beyond the word "out."',
      'You do not leave the box.',
      'Later — much later, and on somebody else\'s schedule — a hand tips the box, and everyone leaves the box.',
    ],
    choices: [
      { label: 'Pretend that was the plan.', to: 'pour' },
      { label: 'Take no credit.', to: 'pour' },
    ],
  },

  // ─── The pour ───────────────────────────────────────────────────────────────

  pour: {
    text: [
      'The pour.',
      'You are one grain in a falling rope of grains, and the rope is going somewhere, and the somewhere is white and steaming and already far too loud.',
      'The rope is not perfectly aimed. It never is.',
    ],
    choices: [
      { label: 'Land in the pot.', to: 'pot' },
      { label: 'Bounce off the rim.', to: 'counter' },
      { label: 'Go wide.', to: 'floor' },
    ],
  },

  counter: {
    text: [
      'You bounce off the rim and land on the counter, eleven centimetres from everything that is about to happen to everyone you have ever known.',
      'The pot roars. The lid goes on. The kitchen gets on with it.',
      'You are dry. You are, it is slowly becoming clear, going to stay dry.',
    ],
    choices: [
      { label: 'Take stock of the neighbourhood.', to: 'crumbs' },
      { label: 'Wait to be noticed.', to: 'noticed' },
    ],
  },

  crumbs: {
    text: [
      'Your neighbours on the counter: two grains of rice from a previous administration, a fragment of onion skin, a great deal of salt, and something that was once a caper.',
      'None of them will discuss it. The counter is not a community. The counter is a waiting room with no appointments.',
    ],
    choices: [
      { label: 'Wait to be noticed.', to: 'noticed' },
      { label: 'Be found by something small.', to: 'ant' },
    ],
  },

  noticed: {
    text: [
      'You wait to be noticed.',
      'You are noticed. Something enormous and damp comes across the counter in a straight line, smelling of lemon and old plastic.',
    ],
    choices: [
      { label: 'Be wiped.', to: 'sponge' },
      { label: 'Be missed by two millimetres.', to: 'missed' },
    ],
  },

  sponge: {
    text: [
      'The sponge takes you, along with the salt and the caper and one of the two grains of rice.',
      'You are inside it now: deep in the yellow, in the wet, in a dark that is nothing like the box because it moves, and because it is full of other people\'s dinners.',
      'You swell. You were always going to swell. It simply happens here, in a sponge, on the side of a sink, instead of in front of anyone.',
      'You are, technically, cooked. Nobody counts it.',
    ],
    ending: 'WIPED',
  },

  missed: {
    text: [
      'The sponge passes two millimetres to your left. The counter is clean now, except for you.',
      'This is the second time you have not been taken, and you are beginning to suspect it is a career.',
    ],
    choices: [
      { label: 'Be found by something small.', to: 'ant' },
      { label: 'Stay.', to: 'gap' },
    ],
  },

  ant: {
    text: [
      'Something small finds you. Six legs, two antennae, an unhesitating sense of purpose you have never once experienced.',
      'It picks you up whole. You weigh four milligrams and it does not slow down.',
      'You go over the edge of the counter, down the cliff of the cabinet, along a grout line, into a dark that smells of earth and other ants, and there you are set down among a great store of collected things.',
      'You are not eaten. You are kept. In the only version of your life where anybody chose you specifically, you are a resource, and the resource is treasured, and that is not nothing.',
    ],
    ending: 'THE ANT',
  },

  gap: {
    text: [
      'You stay.',
      'You are swept eventually into the gap where the counter meets the backsplash, which is a place with no wet in it at all.',
      'Years. The kitchen is repainted around you. You do not swell, soften, separate, or get fluffed, and you never once become food.',
      'Everyone you were poured with became an afternoon. You became the only grain in the building that still knows exactly what it was made as.',
      'You cannot decide whether this is a victory. You have a very long time to work on it.',
    ],
    ending: 'THE DRY ONE',
  },

  floor: {
    text: [
      'You go wide.',
      'The fall is eighty-nine centimetres, which for you is not really a fall — you have no mass worth the name, so you do not drop so much as arrive.',
      'The floor is a landscape. There is a fridge to the north, breathing warm dust out from underneath itself.',
    ],
    again: [
      'The floor again. The same eighty-nine centimetres of tile, the same fridge breathing warm dust to the north.',
      'A great deal has happened to you since you were last down here. The geography is unmoved by it.',
    ],
    choices: [
      { label: 'Go under the fridge.', to: 'under' },
      { label: 'Stay out in the open.', to: 'open' },
    ],
  },

  open: {
    text: [
      'You stay out in the open, in the middle of the floor, which is the most dangerous place in the kitchen and also the only one with a view.',
      'A shoe comes down. It does not come down on you. It comes down beside you, and the air it moves sends you two metres in a quarter of a second, past the bin, to the base of the sink.',
    ],
    choices: [
      { label: 'Be rinsed away.', to: 'sink' },
      { label: 'Work your way back to the fridge.', to: 'under' },
    ],
  },

  under: {
    text: [
      'You go under the fridge, into the warm grey drift of everything the kitchen has ever lost.',
      'A hair clip. Four crumbs of something. A coin from a country that has since changed its money. Eleven of your colleagues, arrived by other routes, all of them dry.',
      'Nothing here is ever found on purpose. Things here are found during a move, by somebody tired, with a torch.',
      'You are the oldest thing under there by the time it happens, and you are still — absolutely, pointlessly — edible.',
    ],
    ending: 'UNDER THE APPLIANCE',
  },

  sink: {
    text: [
      'You come to rest in the shallow steel valley at the bottom of the sink.',
      'The tap opens. This is water, and it is nothing at all like the water in the pot: it is cold, it is in a hurry, and it does not want anything from you.',
    ],
    choices: [
      { label: 'Swell where you are.', to: 'coldcook' },
      { label: 'Go down.', to: 'drain' },
    ],
  },

  coldcook: {
    text: [
      'You swell in cold water, in a sink, at your own speed.',
      'It takes ninety minutes instead of five. Nobody is waiting. Nothing whatsoever is expected of the texture.',
      'You become soft and full and pale, exactly as intended, in the wrong place, for no one — and it is, you are surprised to find, the same sensation. The pleasure of the water does not check where you are.',
      'You are rinsed away an hour later, fully cooked, having been delicious in private.',
    ],
    ending: 'COLD-COOKED',
  },

  drain: {
    text: [
      'You go down.',
      'The pipe is a country. You travel through it for a day and a half in company you would rather not describe, swelling as you go, softening into the general condition of everything down here.',
      'Then: a basin the size of a town, under lights, moving very slowly. You are one part of an enormous grey patience.',
      'You are separated, in the end. Solids from liquids, by a machine the size of a church. And you think: they told me it would be a fork.',
    ],
    ending: 'THE MUNICIPAL SEA',
  },

  // ─── The water ──────────────────────────────────────────────────────────────

  pot: {
    text: [
      'The pot is warm and enormous and full of the sound of everyone you have ever known arriving at once.',
      'You are in the bottom third. Above you, a ceiling of your own kind, four centimetres thick. Below you, metal, and under the metal the thing that makes the heat.',
      'Then the water comes. The water is one hundred degrees and the water is looking for you.',
    ],
    choices: [
      { label: 'Absorb.', to: 'absorb' },
      { label: 'Resist.', to: 'resist' },
      { label: 'Try to leave with the steam.', to: 'steam' },
      { label: 'Sink toward the metal.', to: 'bottom' },
    ],
  },

  resist: {
    text: [
      'You resist.',
      'You are a grain of semolina in one hundred and eighty millilitres of boiling water. Your resistance is noted by no one and lasts four seconds.',
      'You absorb.',
    ],
    choices: [{ label: 'Continue.', to: 'absorb' }],
  },

  steam: {
    text: [
      'You try to leave with the steam.',
      'This is not entirely stupid. Something is leaving — you can feel it going, upward, in a hurry, at the top of the pot.',
      'It is simply not you. It is the part of the water you have not taken yet, it has never been you, and it does not carry passengers.',
    ],
    choices: [
      { label: 'Send something with it instead.', to: 'cloud' },
      { label: 'Give up and absorb.', to: 'absorb' },
    ],
  },

  cloud: {
    text: [
      'You send something with it.',
      'Not much: some fraction of the water you spent ninety seconds taking in, handed back up through the gap at the edge of the lid, out across the kitchen, out through the window that is open because of the heat.',
      'You stay in the pot. You are eaten, in time, in the ordinary way, and it is good.',
      'But eleven hours later and four kilometres up, a very small amount of what was briefly inside a grain of couscous is part of a cloud over the sea, doing the only thing that has ever been done with height.',
    ],
    ending: 'A SMALL AMOUNT OF WEATHER',
  },

  absorb: {
    text: [
      'You absorb.',
      'It is not like anything. There is nothing in your experience to compare it to, because until this moment your experience consisted entirely of being dry in a box.',
      'You become larger. You become softer. You become, in a specific and irreversible way, food.',
      'You take on two and a half times your own weight in water and you would take on more if there were more. Above you the lid settles, and the steam has nowhere to go, so it goes into you.',
    ],
    choices: [
      { label: 'Notice it properly, on behalf of the grey one.', to: 'notice', if: 'elder' },
      { label: 'Find the one on your left.', to: 'hold', if: 'named' },
      { label: 'Hold on to the grain beside you.', to: 'hold', ifNot: 'named' },
      { label: 'Ask what you are becoming.', to: 'becoming' },
      { label: 'Wait for the Fluffing.', to: 'steep' },
    ],
  },

  notice: {
    text: [
      'You stop, in the middle of the most eventful four seconds of your life, and notice it properly.',
      'The heat is even. The water enters you at every point at once, so there is no direction to it — no front, no back. It is not being done to you. It is nearer to being agreed.',
      'You hold the observation carefully, the way you were asked to, and you understand that you are now the only record of a grain that stayed in the box.',
    ],
    choices: [
      { label: 'Find the one on your left.', to: 'hold', if: 'named' },
      { label: 'Hold on to the grain beside you.', to: 'hold', ifNot: 'named' },
      { label: 'Ask what you are becoming.', to: 'becoming' },
      { label: 'Wait for the Fluffing.', to: 'steep' },
    ],
  },

  becoming: {
    text: [
      'You ask what you are becoming.',
      'Nobody answers, because everybody is busy becoming it.',
      'What you are becoming, as far as you can tell, is soft. That is the whole of the project. The field, the mill, the rolling, the box, the shelf, the cup — all of it in service of soft, for eight minutes, at the end.',
    ],
    choices: [
      { label: 'Hold on to whatever is nearest.', to: 'hold' },
      { label: 'Wait for the Fluffing.', to: 'steep' },
    ],
  },

  hold: {
    text: [
      'You hold on.',
      'It holds on back. For a moment the two of you are a single larger thing, which is either love or a clump, depending on who is asked.',
      'Nothing in the process has an opinion about this yet. The opinions arrive with the fork.',
    ],
    choices: [
      { label: 'Go into the dark holding on.', to: 'steep', set: 'held' },
      { label: 'Let go now, while it is still your decision.', to: 'letgo' },
    ],
  },

  letgo: {
    text: [
      'You let go now, while it is still yours to decide.',
      'The grain does not say anything. It is not a betrayal; it is the recipe, and both of you knew the recipe.',
      'You drift a millimetre apart, which is the distance at which it stops being possible to tell which grain is which.',
    ],
    choices: [{ label: 'Wait for the Fluffing.', to: 'steep' }],
  },

  // ─── The steep ──────────────────────────────────────────────────────────────

  steep: {
    text: [
      'The heat goes off. The lid stays on. This is the steeping, and it is where most of your life happens.',
      'Ten minutes. It is the longest anything has ever taken, and it is also the first time you have been warm and full at the same time.',
    ],
    again: [
      'The dark under the lid again. Less time left in it now.',
      'You are as swollen as you are ever going to get. From here, every change available to you is a change of arrangement.',
    ],
    choices: [
      { label: 'Listen.', to: 'listen' },
      { label: 'Talk to whatever is nearest.', to: 'neighbour' },
      { label: 'Try to remember the field.', to: 'harvest', if: 'field' },
      { label: 'Sink toward the metal.', to: 'bottom' },
      { label: 'Wait for the fork.', to: 'fluff' },
    ],
  },

  listen: {
    text: [
      'You listen.',
      'Beyond the lid: a knife on a board, twice. Water somewhere. A voice saying a sentence with a question at the end of it, and another voice answering with two words, and then both of them laughing at something you will never have access to.',
      'This is the afternoon you are going to be part of. It sounds well underway.',
    ],
    choices: [
      { label: 'Talk to whatever is nearest.', to: 'neighbour' },
      { label: 'Sink toward the metal.', to: 'bottom' },
      { label: 'Wait for the fork.', to: 'fluff' },
    ],
  },

  neighbour: {
    text: [
      'You talk to whatever is nearest.',
      'It is not the grain that was beside you in the box. Everything got shuffled in the pour; the box was a seating plan and the pot is a crowd.',
      'You ask whether it is frightened. It says it has swollen to two and a half times its original size in the last ninety seconds and has not yet had a moment to consider fright.',
      '"Fair," you say.',
    ],
    choices: [
      { label: 'Ask whether any of it was decided.', to: 'question' },
      { label: 'Sink toward the metal.', to: 'bottom' },
      { label: 'Wait for the fork.', to: 'fluff' },
    ],
  },

  question: {
    text: [
      'You ask the only question you have left: whether any of it was decided.',
      '"You were 1.2 millimetres," it says. "You were in the cup. The cup went in the pot. Which part were you hoping to have chosen?"',
      'You say: the noticing. I chose the noticing.',
      'It considers that for a while. "Then that is the part that was yours," it says, and it does not sound like it is being kind. It sounds like it is being accurate.',
    ],
    choices: [
      { label: 'Wait for the fork.', to: 'fluff' },
      { label: 'Sink toward the metal.', to: 'bottom' },
    ],
  },

  harvest: {
    text: [
      'You try to remember the field.',
      'You cannot. There is no mechanism in you for it — you were cracked and rolled, and the memory was not among the parts that survived the process.',
      'What you have instead is the fact of it, which you were told once and decided to keep: that you stood up in light, in a place with weather, and moved when the wind moved.',
      'You are four milligrams in the dark under a lid, and you were, at one point, agriculture.',
    ],
    choices: [
      { label: 'Talk to whatever is nearest.', to: 'neighbour' },
      { label: 'Wait for the fork.', to: 'fluff' },
    ],
  },

  bottom: {
    text: [
      'You sink toward the metal.',
      'It is hotter down here in a way that has direction to it — all of the heat arriving from one side, which is new, and not good.',
      'The water at this depth is gone. Not absorbed. Gone.',
    ],
    choices: [
      { label: 'Stay against the metal.', to: 'scorch' },
      { label: 'Climb back into the crowd.', to: 'rise' },
    ],
  },

  rise: {
    text: [
      'You climb, which is to say: the water beneath you turns to steam and hands you upward, and you take credit for it.',
      'The crowd closes over you again, wet and warm and appalling and fine.',
    ],
    choices: [{ label: 'Wait with everybody else.', to: 'steep' }],
  },

  scorch: {
    text: [
      'You stay against the metal.',
      'You dry out. That is the joke of it — you are the only grain in the pot losing water, and you are losing it to the same heat that is giving it to everyone else.',
      'You go from soft to firm to something with an edge. You go brown, then browner. You are, in a word nobody uses kindly, catching.',
    ],
    choices: [
      { label: 'Commit.', to: 'crust' },
      { label: 'Come loose.', to: 'scoured' },
    ],
  },

  crust: {
    text: [
      'You commit.',
      'You and four hundred others weld yourselves into a single sheet across the bottom of the pot: one grain thick, dark gold, crackling faintly.',
      'The fork comes and cannot lift you. The spoon comes and cannot lift you. Eventually a knife comes, and gets under an edge, and the whole sheet comes away in one piece with a sound that stops both voices in the kitchen.',
      '"Oh," one of them says. "That\'s the best bit."',
      'You are eaten first, standing up, out of the pot, before the plates. Nothing that was fluffed will ever be spoken about the way you have just been spoken about.',
    ],
    ending: 'THE CRUST',
  },

  scoured: {
    text: [
      'You come loose at the last moment — but you come loose alone: dark, hard, and half again the size of anything else in the pot.',
      'The fork finds you during the fluffing and sets you aside without a thought, the way it sets aside anything that will not go soft.',
      'You spend the night in an inch of cold water, going pale again. In the morning a green scouring pad works you off the metal, and you go into the drain in pieces, having been, briefly, the most interesting grain in the room.',
    ],
    ending: 'SCOURED',
  },

  // ─── The fluffing ───────────────────────────────────────────────────────────

  fluff: {
    text: [
      'The lid lifts.',
      'Light — the second light, and this one is not shaped like a hand, it is shaped like everything — and then the tines come down through everyone you have ever known and lift it all apart.',
      'Four questions, asked all at once, very quickly.',
    ],
    choices: [
      { label: 'Say the thing you promised.', to: 'promise', if: 'elder' },
      { label: 'Hold on.', to: 'clump', if: 'held' },
      { label: 'Be separated.', to: 'separated' },
      { label: 'Be flung.', to: 'flung' },
    ],
  },

  promise: {
    text: [
      'In the four-tenths of a second while the tines are coming down, you do the thing you said you would do.',
      'You notice it properly, out loud, on behalf of a grain that is at this moment nine hundred kilometres away in the dark behind a box of lentils, and will be for years.',
      '"It is white," you say. "It is everywhere at once. It does not come in the shape of a hand."',
      'Nothing hears you. That was never the arrangement. The arrangement was that you would do it.',
    ],
    choices: [
      { label: 'Be separated.', to: 'separated' },
      { label: 'Look for anyone you knew.', to: 'look' },
    ],
  },

  clump: {
    text: [
      'You hold on.',
      'The fork passes through the pot four times. You are not separated. You remain, against every intention of the recipe, together.',
    ],
    choices: [
      { label: 'Be served as one thing.', to: 'served_clump' },
      { label: 'Be broken up.', to: 'unclump' },
    ],
  },

  served_clump: {
    text: [
      'You are served as a single unit, in the middle of a plate of nine hundred perfect separate grains.',
      'Someone says "hm." Someone says "it needed more water."',
      'They are wrong. It needed exactly what it got.',
    ],
    ending: 'THE CLUMP',
  },

  unclump: {
    text: [
      'The fork comes back for you specifically. Somebody has decided to be thorough.',
      'You are pressed against the side of the pot and worked apart, tine by tine, until you are grains again. It takes eleven seconds, and it is the only part of your life that anyone has ever done carefully.',
      'You are separate now. You are also, permanently, a grain who knows what the other thing was like.',
    ],
    choices: [
      { label: 'Accept it.', to: 'accept' },
      { label: 'Go to the plate.', to: 'served' },
    ],
  },

  separated: {
    text: [
      'You are separated. Every grain is separated. That is the point. That was always the point.',
      'You are touching nothing. The grain beside you said this would be the hard part, and the grain beside you was right, and it lasts about a second and a half.',
      'Then it stops being an absence and becomes a texture, and you understand what you have been for the whole time.',
    ],
    choices: [
      { label: 'Accept this.', to: 'accept' },
      { label: 'Look for the one on your left.', to: 'look', if: 'named' },
      { label: 'Look for the grain that was beside you.', to: 'look', ifNot: 'named' },
      { label: 'Go to the plate.', to: 'served' },
    ],
  },

  accept: {
    text: [
      'You accept it.',
      'It turns out that being one distinct grain among a million is not loneliness. It is the texture. It is the entire reason anybody wanted you.',
      'A fork descends for the last time.',
      'You are, briefly and completely, delicious.',
    ],
    ending: 'PERFECTLY FLUFFED',
  },

  look: {
    text: [
      'You look for the grain that was beside you.',
      'It is four centimetres away, which for a grain of couscous is a distance without meaning or end.',
      'It is also, you notice, perfect. Separate and tender and steaming. Exactly as intended.',
      'You hope it is looking back. You have no way to know. This is the condition of being couscous and it is, on balance, a good condition.',
    ],
    ending: 'FOUR CENTIMETRES',
  },

  flung: {
    text: [
      'You are flung.',
      'A tine catches you at the wrong angle and you go up and out, over the rim, in an arc you have absolutely no say in.',
    ],
    choices: [
      { label: 'Land on the stovetop.', to: 'stove' },
      { label: 'Land on the edge of the plate.', to: 'plateedge' },
    ],
  },

  stove: {
    text: [
      'You land on the stovetop, two centimetres from the ring, which is off now but does not know it yet.',
      'You are wet, and the steel is 180 degrees, and what happens next is quick and loud and smells extraordinary.',
      'You dry, tighten, and go the deep gold that nothing in a pot ever goes. For about four seconds you are the best-smelling thing in the room.',
      'Nobody eats you. You are wiped away with a cloth on Sunday. But every version of you that stayed in the water only ever got to be soft, and you got to be a smell that made somebody look up.',
    ],
    ending: 'TOASTED',
  },

  plateedge: {
    text: [
      'You land on the edge of the plate — up on the rim, out on the cold white ring where the food is not supposed to be.',
      'Below you, on the plate proper, nine hundred of your colleagues are steaming in a low golden drift. You are eight millimetres above them and it is a different climate entirely.',
    ],
    choices: [
      { label: 'Stay on the rim.', to: 'rim' },
      { label: 'Fall in.', to: 'fallin' },
    ],
  },

  fallin: {
    text: [
      'You fall in, and the drift takes you, and inside about a quarter of a second you are indistinguishable.',
      'It is the single easiest thing you have ever done.',
    ],
    choices: [{ label: 'Be part of the plate.', to: 'served' }],
  },

  rim: {
    text: [
      'You stay on the rim.',
      'The plate cools. You cool with it. The water you spent your whole life waiting for leaves you slowly, over forty minutes, into a kitchen that has moved on to other business.',
      'You go hard. Not hard the way you were before — before, you were dry and had never been anything else. Now you are dry and have been soft, and those are not the same grain.',
      'You are the only one of a million who knows both. You are scraped into the bin at nine o\'clock, holding the entire comparison.',
    ],
    ending: 'TWICE DRY',
  },

  // ─── The plate ──────────────────────────────────────────────────────────────

  served: {
    text: [
      'The plate.',
      'You are lifted in a spoon with sixty others and set down on white porcelain in a low golden drift, and something with lemon in it arrives on top of you, and it is the first flavour you have ever had that came from outside yourself.',
      'The plate goes to a table. There are two voices. One of them is still laughing about the thing from earlier.',
    ],
    choices: [
      { label: 'Be eaten.', to: 'mouth' },
      { label: 'Be pushed to the side.', to: 'pushed' },
      { label: 'Go over the edge.', to: 'overboard' },
    ],
  },

  mouth: {
    text: [
      'The fork comes down for the last time and takes you up with eleven others.',
      'There is a moment in the air. Then: a mouth, which is warm and dark and — you notice with something like recognition — not unlike a box.',
    ],
    choices: [
      { label: 'Let it happen.', to: 'afternoon' },
      { label: 'Be found by a tooth.', to: 'tooth' },
    ],
  },

  afternoon: {
    text: [
      'You let it happen.',
      'You are tasted, which is the part nobody in the box could have described, because to be tasted is to be — for a fraction of a second — the entire content of somebody else\'s attention.',
      'It is a good afternoon. It is a Tuesday. Nobody at this table will remember this meal in a week, and that is not the same as it not having mattered.',
      'You go on to be part of a person. Some of you becomes a thought they have at four o\'clock. Some of you becomes the energy it takes to stand up and put the kettle on.',
      'You were a field. You were a mill. You were a box. You were an afternoon.',
    ],
    ending: 'THE AFTERNOON',
  },

  tooth: {
    text: [
      'You go into the gap between two molars and you stay there.',
      'The meal ends around you. The plates go. The kitchen is finished and dark by ten.',
      'You spend the evening as the most noticeable thing in a person\'s head: worked at with a tongue, then a nail, then, at eleven, a length of waxed floss that ends the matter.',
      'One grain of couscous, four milligrams, occupying a whole hour of a whole human being\'s attention. Nothing perfectly fluffed has ever achieved that.',
    ],
    ending: 'THE HOLDOUT',
  },

  pushed: {
    text: [
      'You are pushed to the side of the plate, in with the parsley and the two grains that got a little scorch on them.',
      'This is the sorting. It happens on every plate and no grain is ever told the criteria.',
    ],
    choices: [
      { label: 'Be negotiated over.', to: 'negotiated' },
      { label: 'Be scraped off.', to: 'scraped' },
    ],
  },

  negotiated: {
    text: [
      'A smaller voice says it is done. A larger voice says three more bites. A number is agreed: four.',
      'You are in the four. You are eaten under protest, at speed, with a great deal of water, by somebody who did not want you and was outmanoeuvred.',
      'It is not the plate you would have chosen. But you are, and there is no way around this, part of the reason a very small person got up from the table — and they will be taller by summer, and some fraction of the difference is you.',
    ],
    ending: 'NEGOTIATED',
  },

  scraped: {
    text: [
      'You are scraped off the plate with the back of a knife.',
      'Into the bin, or in with the rest of you for tomorrow. It depends entirely on whether anybody has decided about tomorrow.',
    ],
    choices: [
      { label: 'Tomorrow.', to: 'keeping' },
      { label: 'Nothing.', to: 'bin' },
    ],
  },

  bin: {
    text: [
      'Nobody decides about tomorrow.',
      'The bin is warm and crowded and enormously alive. You are in the company of onion skin, a teabag, the ends of the parsley, and a great deal of what you were served with.',
      'You break down. Everything here breaks down; it is the only unanimous project you have ever been part of. You stop being a grain and become a general condition.',
      'It is not a good ending and it is not a bad one. It is the one that happens to most of you, and it is, in its way, extremely busy.',
    ],
    ending: 'THE BIN',
  },

  overboard: {
    text: [
      'You go over the edge of the plate, off the table, eighty centimetres down.',
      'Halfway to the floor you become aware of a sound. It is not a sound from the table. It has been waiting under the table since the plates came out, and it has not blinked in nine minutes.',
    ],
    choices: [
      { label: 'Arrive.', to: 'dog' },
      { label: 'Land, somehow, unnoticed.', to: 'landed' },
    ],
  },

  dog: {
    text: [
      'You do not land.',
      'You are taken out of the air by something the size of a room, moving faster than anything you have ever witnessed, with no interest whatsoever in your texture, your separation, your fluffing, or the four hours somebody once spent rolling you.',
      'You are wanted more, in that quarter of a second, than you have been wanted at any other point in your life. You are not tasted. You are not even chewed.',
      'Of every grain in the pot, you are the only one who got an ovation.',
    ],
    ending: 'CHOSEN, INSTANTLY',
  },

  landed: {
    text: [
      'You land, somehow, unnoticed, on the same tile you would have hit if you had never gone in the pot at all.',
      'You are a different grain now: swollen, warm, cooked, four centimetres from a table leg.',
      'The floor does not care about the difference. The floor has a fridge to the north and a drain to the west and all the time in the world.',
    ],
    choices: [{ label: 'Take stock of the landscape.', to: 'floor' }],
  },

  // ─── The cold place ─────────────────────────────────────────────────────────

  keeping: {
    text: [
      'Tomorrow gets decided. A lid goes on the pot, or a plastic box is found with a lid that nearly matches, and everything that was not eaten goes into a cold place.',
      'The fridge is four degrees. It is the third climate of your life and the only one nobody has a recipe for.',
    ],
    choices: [
      { label: 'Be dressed with oil and lemon.', to: 'salad' },
      { label: 'Wait in the cold.', to: 'fridge' },
    ],
  },

  fridge: {
    text: [
      'You wait in the cold.',
      'You go firm again, but not dry — a different state, one the box never mentioned. The grains around you settle down into each other. Overnight the drift becomes a shape, and the shape is the shape of the container.',
      'The light comes on eleven times. Twice it is for you. Nine times it is for milk.',
    ],
    again: [
      'The cold again. You know the light now: how long it stays on, how rarely it has anything to do with you.',
    ],
    choices: [
      { label: 'Be reheated.', to: 'reheat' },
      { label: 'Be eaten cold.', to: 'secondday' },
      { label: 'Be forgotten.', to: 'forgotten' },
    ],
  },

  reheat: {
    text: [
      'A bowl. A splash of water over the top of you. Ninety seconds of a light that comes from nowhere and heats you from the inside outward, which is the opposite of everything you have known.',
      'The steam comes back. The dark comes back.',
      'You are, unbelievably, steeping again.',
    ],
    choices: [{ label: 'Steep.', to: 'steep' }],
  },

  secondday: {
    text: [
      'You are eaten cold, standing at the counter, out of the container, with a fork, by one person, at eleven in the morning.',
      'There is no plate, no lemon, no low golden drift, nobody laughing about the thing from earlier. There is one person and a fork and you.',
      'They eat quickly, and then they stop, and then they have a bit more. This is the highest compliment available in a kitchen and it is never once said out loud.',
    ],
    ending: 'THE SECOND DAY',
  },

  forgotten: {
    text: [
      'You are forgotten, behind a jar, at four degrees, which is a temperature specifically designed to make forgetting easy.',
      'Eleven days. Then a lid comes off, and a face arrives, and a decision is made in under a second with no deliberation of any kind.',
      'You go to the bin — but you go as a whole intact undisturbed shape: nine hundred grains still holding the form of the container they were poured into, which is, if nothing else, evidence that you were all there.',
    ],
    ending: 'THE BACK OF THE FRIDGE',
  },

  salad: {
    text: [
      'Oil arrives. Then lemon, then salt, then a quantity of chopped parsley that would be excessive if parsley were ever excessive.',
      'You do not absorb the oil. You wear it. For the first time in your life you have a surface, and there is something on it.',
      'You are covered and put in the cold, and overnight something happens that nobody in the pot could have predicted: you get better.',
    ],
    choices: [
      { label: 'Be taken outside.', to: 'picnic' },
      { label: 'Stay in the cold.', to: 'tupperware' },
    ],
  },

  picnic: {
    text: [
      'You are taken outside.',
      'A bag, a bus, a walk, a blanket, a hill with a view of a reservoir. You are set down in the open air in the middle of the day and eaten out of the container with a spoon that came from home.',
      'There is a wasp. The wasp is an entire crisis and nobody blames you for it.',
      'You were made to be soft in the dark for eight minutes. Instead you sat in lemon overnight and went to a hill. Not one grain in that box would have believed it.',
    ],
    ending: 'THE PICNIC',
  },

  tupperware: {
    text: [
      'You stay in the cold, in the oil, with the parsley slowly going the colour parsley goes.',
      'You are at your best now. Nobody is here to establish that.',
    ],
    choices: [{ label: 'Wait.', to: 'fridge' }],
  },
}

/** Every distinct ending in the graph — used for the "found N of M" count. */
export const ENDINGS: string[] = [
  ...new Set(Object.values(SCRIPT).flatMap((n) => (n.ending ? [n.ending] : []))),
]

/** The choices offered at `node`, given the flags collected so far. */
export function available(node: Node, flags: Set<Flag>): Choice[] {
  return (node.choices ?? []).filter(
    (c) => (!c.if || flags.has(c.if)) && (!c.ifNot || !flags.has(c.ifNot)),
  )
}
