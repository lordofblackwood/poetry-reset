// Original invitations: each collection can become a single work, one small piece at a time.
const collection = (id, title, kind, description, thread, rows) => ({ id, title, kind, description, thread,
  prompts: rows.map(([title, text, followup, category, skill], i) => ({
    id: `connected-${id}-${String(i + 1).padStart(2, '0')}`, collectionId: id, part: i + 1, title,
    text, followup, category, skill, source: 'connected',
  })),
});
export const COLLECTIONS = [
  collection('unfinished-town', 'A town nobody has finished', 'Build a shared world',
    'Sixteen pieces that become a town: its work, customs, voices, and one thing still being made.',
    'Reuse a name, place, or object you have already invented. Each return makes the town more yours.', [
      ['The first landmark', 'A town is still being invented. Begin with one public object that everyone uses but nobody quite understands. Show someone using it before breakfast.', 'Give the object a name someone might use in conversation.', 'wonder', 'World building'],
      ['A useful trade', 'In the same town, someone earns a living doing a job that exists nowhere else. Describe one ordinary task, including a tool that has been repaired more than once.', 'Let the public object from another piece make a brief appearance, if you have one.', 'scene', 'Concrete detail'],
      ['The noticeboard', 'Write three notices pinned to your town’s public noticeboard. Let one be practical, one peculiar, and one an invitation someone has not yet accepted.', 'Give two notices a small detail in common.', 'play', 'Multiple voices'],
      ['An unofficial map', 'A resident draws a map of the town using sounds instead of street names. Write the directions from their door to a place they are glad exists.', 'Include one sound that changes with the time of day.', 'wonder', 'Sensory detail'],
      ['The open door', 'Choose a building in your town that keeps one door unlocked. Show what a newcomer finds inside, then one small thing they leave for the next person.', 'Let the left-behind object return in another piece.', 'agency', 'Reciprocity'],
      ['A local disagreement', 'Two people in your town disagree about how an ordinary custom began. Give each a convincing version while they work on the same practical task.', 'Let the work finish even though the disagreement does not.', 'voice', 'Dialogue'],
      ['A borrowed object', 'Someone borrows an object from a neighbor in your town. By the time it comes back, it can do one new thing. Show the owner discovering this.', 'Name a previous borrower, even if this is their first appearance.', 'wonder', 'Connection'],
      ['The small celebration', 'Your town celebrates something most places would not notice. Write the preparations through three people doing different jobs, then the sound that tells them it has begun.', 'Let one familiar object be used in a new way.', 'play', 'Parallel scenes'],
      ['A visitor’s mistake', 'A visitor mistakes one of your town’s practical habits for a ceremony. Let a resident explain while continuing the task, without making the visitor feel foolish.', 'Keep one part of the habit unexplained.', 'voice', 'Character'],
      ['The weather arrives', 'Weather reaches your town in an unusual way. Show how it changes two places you have already invented, or invent two places it can change.', 'Connect the places with one traveling detail.', 'scene', 'Recurring imagery'],
      ['The repair', 'Something important in your town stops working. Three people arrive with different ideas about the repair. Write the moment their separate skills become useful together.', 'Give the repair a visible seam that can remain in future pieces.', 'agency', 'Cooperation'],
      ['The quiet hour', 'Visit the town when most people are asleep. Name three things still doing their work and let one of them be grateful for the quiet.', 'Return to a place from an earlier piece from a new angle.', 'gentle', 'Attention'],
      ['A rule rewritten', 'The noticeboard carries a rule that no longer fits the town. Write the old sentence, the proposed replacement, and one small event that explains the change.', 'Let the replacement leave more room for someone.', 'agency', 'Revision'],
      ['The shared table', 'Bring two people from different pieces of your town together at a meal. Their conversation should reveal one connection neither knew they had.', 'Let an object on the table carry the connection.', 'voice', 'Convergence'],
      ['What is still being built', 'At the edge of your town, something is unfinished. Show one person adding a small part to it, without explaining what the finished thing will be.', 'Leave a task another person could choose to take up.', 'scene', 'Open ending'],
      ['The landmark again', 'Return to the first public object you imagined for the town. Show someone using it again. Let one detail reveal how much world has gathered around it.', 'Choose a line from this piece that could open the whole collection.', 'wonder', 'Return and transformation'],
    ]),
  collection('small-transformations', 'A book of small transformations', 'Grow a poetry collection',
    'Sixteen poems that follow a recurring object or image as its meaning changes.',
    'Choose a recurring image—a key, a cup, a bird, a blue thread. Let it return without making it mean the same thing every time.', [
      ['The recurring thing', 'Choose an ordinary object or image you could return to across a collection: a key, a cup, a bird, a thread, or something of your own. Describe it doing exactly what it usually does.', 'Keep one precise detail available for later poems.', 'gentle', 'Observation'],
      ['A change of scale', 'Return to your recurring thing. Make it small enough to fit in an unexpected place, or large enough to become a place. Show someone adjusting to the new size.', 'Keep one detail unchanged from its ordinary form.', 'wonder', 'Scale'],
      ['The other voice', 'Let your recurring thing describe the person who uses or notices it. Give it one accurate observation and one understandable misunderstanding.', 'End with a request it has never been able to make.', 'voice', 'Persona'],
      ['A job it never had', 'Give your recurring thing a new job that is useful to someone. Show its first day through one small success and one awkward practical problem.', 'Let a verb from an earlier piece take on a new use.', 'play', 'Transformation'],
      ['Its place in a room', 'Write a room around your recurring thing. Let the reader feel its presence without naming it until the last line—or without naming it at all.', 'Use distance and arrangement rather than explanation.', 'scene', 'Omission'],
      ['Instructions for use', 'Write instructions for using your recurring thing that begin practically and become slightly impossible. Keep at least one step a reader could actually follow.', 'Let the final instruction change how the first one sounds.', 'play', 'Borrowed form'],
      ['A meeting', 'Place your recurring thing beside another ordinary thing it has never met. Write a conversation in which each discovers a use for the other.', 'Give their discovery a physical result.', 'voice', 'Dialogue'],
      ['The blank space', 'Write about the space your recurring thing leaves when it is moved elsewhere. Show how someone uses that space before the thing returns.', 'Let the absence be practical, curious, or funny rather than automatically sad.', 'gentle', 'Negative space'],
      ['One changed word', 'Choose a line from a piece in this collection. Change one word, then write a new poem that makes the changed line feel inevitable. If this is your first piece, invent the two versions now.', 'Keep both versions somewhere in the poem so their difference can be heard.', 'agency', 'Reframing'],
      ['In another season', 'Return to your recurring thing in a different season, light, or temperature. Show the change through what someone does with their hands.', 'Use one sensory detail you have not used for it before.', 'scene', 'Sensory variation'],
      ['The impossible inventory', 'List what your recurring thing could contain, remember, carry, or make possible. Begin with the literal and let the last item surprise the earlier ones.', 'Arrange the list so its order matters.', 'wonder', 'Accumulation'],
      ['The shortest version', 'Make the smallest complete poem you can about your recurring thing. Let it contain one movement, even if that movement is only a change in attention.', 'Find the word that carries the most weight and give it room.', 'gentle', 'Compression'],
      ['Two truths', 'Write two short sections about your recurring thing that seem to contradict each other. Give each section a concrete scene in which it is right.', 'Use the same closing phrase in both sections if it helps.', 'agency', 'Contrast'],
      ['In someone else’s hands', 'Let your recurring thing pass to a person who uses it differently. Show the difference through an action rather than a description of the person.', 'Carry one small detail forward from its earlier use.', 'scene', 'Continuity'],
      ['The connecting page', 'Choose two images from different pieces in this collection. Write the encounter that makes them belong in the same book. If you are starting here, choose two things that seem unrelated.', 'Let neither image explain the other completely.', 'wonder', 'Juxtaposition'],
      ['The opening becomes an ending', 'Return to your recurring thing doing what it usually does. Borrow one detail from the first poem, but let the surrounding world make it feel different now.', 'Try placing this poem before the first one. Decide which order opens more possibility.', 'agency', 'Sequence'],
    ]),
  collection('changing-hands', 'The parcel that changes hands', 'Tell a connected story',
    'Sixteen small scenes follow one parcel through different hands. Its journey makes the story.',
    'Keep the parcel’s material, mark, or sound consistent. Carry a detail from each encounter into the next.', [
      ['The parcel', 'Someone wraps an ordinary object as carefully as if it were irreplaceable. Describe the wrapping, the object’s weight or sound, and the address they hesitate before writing.', 'Choose one mark on the parcel that can identify it later.', 'scene', 'Setup'],
      ['The first handoff', 'Your parcel is handed to a courier who recognizes the destination but has never been there. Write the exchange at the door. Let neither person explain everything they know.', 'Give the courier one detail to carry forward besides the parcel.', 'voice', 'Subtext'],
      ['The detour', 'The courier carrying your parcel finds their usual route unavailable. Show the small decision that sends the parcel somewhere it would not otherwise have gone.', 'Make the obstacle ordinary; let the consequence be surprising.', 'agency', 'Causality'],
      ['The temporary shelf', 'Your parcel spends an hour on a shelf among other things waiting to be collected. Describe the place from the viewpoint of someone who has to keep it in order.', 'Let the parcel change one small routine.', 'scene', 'Perspective'],
      ['The wrong name', 'Someone arrives for your parcel using a name that almost matches the address. Write the conversation that decides whether it leaves with them.', 'Let one physical detail matter more than the name.', 'voice', 'Tension'],
      ['A useful interruption', 'While your parcel is being carried, someone nearby needs a small kind of help. Show the carrier deciding what to do with the parcel while their hands are occupied.', 'Let the interruption leave a harmless trace on the wrapping.', 'agency', 'Character through action'],
      ['The rumor', 'Write three versions of a rumor about what is inside your parcel. Let each version reveal the work, hope, or habit of the person telling it.', 'Allow one detail to stay true in all three versions.', 'play', 'Multiple perspectives'],
      ['The shelter', 'Rain, heat, or darkness makes someone bring your parcel indoors for a while. Describe the room through what they move to give it a safe place.', 'Introduce one object that could matter again later.', 'gentle', 'Care in detail'],
      ['The note', 'A person who has briefly kept your parcel adds a note for the next carrier. Write the note and the small event that made it necessary.', 'Keep the note useful even if it is also strange.', 'voice', 'Embedded text'],
      ['The repaired corner', 'One corner of your parcel’s wrapping needs repair. Show someone choosing an unlikely material to mend it, then deciding whether to add their name.', 'Let the repair become part of how the parcel is recognized.', 'scene', 'Continuity'],
      ['A familiar face', 'Bring back someone from an earlier parcel scene. They meet the parcel again in a place they did not expect. Show what they notice has changed.', 'Let them contribute something other than an explanation.', 'wonder', 'Return'],
      ['Two destinations', 'Your parcel can plausibly belong at two different doors. Give each door one concrete reason to be the right one. Show the carrier deciding what to try first.', 'Let the decision create a conversation rather than end the story.', 'agency', 'Choice'],
      ['The waiting person', 'For the first time, visit the person who may be waiting for your parcel. Show what they do while waiting without mentioning the parcel until the end.', 'Include an object or phrase that echoes the opening scene.', 'scene', 'Anticipation'],
      ['The opening', 'Someone finally opens your parcel. Describe the act slowly enough that the wrapping and all its accumulated marks matter. Reveal the contents through what the person does next.', 'Let at least one earlier rumor be both wrong and useful.', 'wonder', 'Payoff'],
      ['The return journey', 'Something from your parcel’s journey now travels back: the wrapping, a note, a repaired object, or a new parcel. Show the first handoff of that return.', 'Keep one mark from the original journey visible.', 'agency', 'Consequence'],
      ['What connected them', 'Write a final scene in which two people touched by the parcel’s journey meet. They need not know the whole story. Let one ordinary gesture show the connection the reader can see.', 'Choose a title that makes the journey feel larger than its destination.', 'voice', 'Resolution'],
    ]),
];
export const COLLECTION_BY_ID = new Map(COLLECTIONS.map(c => [c.id, c]));
export const CONNECTED_PROMPTS = COLLECTIONS.flatMap(c => c.prompts);
export const CONNECTED_BY_ID = new Map(CONNECTED_PROMPTS.map(p => [p.id, p]));
export function collectionFor(prompt) { return COLLECTION_BY_ID.get(CONNECTED_BY_ID.get(prompt?.id)?.collectionId); }
export function collectionPieces(entries, id) {
  return entries.filter(e => e.text?.trim() && collectionFor(e.prompt)?.id === id)
    .sort((a, b) => CONNECTED_BY_ID.get(a.prompt.id).part - CONNECTED_BY_ID.get(b.prompt.id).part || a.date - b.date);
}
export function nextCollectionPrompt(id, entries) {
  const series = COLLECTION_BY_ID.get(id);
  if (!series) return null;
  const written = new Set(collectionPieces(entries, id).map(e => e.prompt.id));
  return series.prompts.find(p => !written.has(p.id)) || null;
}
export function collectionText(id, entries) {
  const series = COLLECTION_BY_ID.get(id);
  if (!series) return '';
  const pieces = collectionPieces(entries, id);
  return `${series.title}\n\n${series.description}\n\n` + pieces.map(e => {
    const prompt = CONNECTED_BY_ID.get(e.prompt.id);
    return `${prompt.part}. ${prompt.title}\n\n${e.text}`;
  }).join('\n\n———\n\n');
}
