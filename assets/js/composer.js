import { uid } from './storage.js';

// Each family pairs compatible situations with open invitations. Parts are authored
// together; we never randomly combine unrelated nouns and call the result a prompt.
const families = [
  ['wonder', 'Personification',
    ['A village hires someone to mend the shadows that have come loose from their owners.', 'A night school opens a class for dreams that people keep forgetting.', 'A railway station puts up a notice asking passengers to collect their misplaced echoes.', 'A gardener is asked to find a new home for a patch of moonlight.'],
    ['Write the first conversation on the job.', 'What small tool turns out to be indispensable?', 'Describe one thing that refuses to be put right.', 'Show the moment someone realizes this is ordinary work.']],
  ['wonder', 'Extended metaphor',
    ['A shop sells jars of weather from days nobody can remember.', 'A street market has a stall selling distances rather than destinations.', 'A department store opens a counter for unfinished coincidences.', 'A tiny shop repairs the space between things.'],
    ['Describe a customer who knows exactly what they need.', 'What does the shopkeeper accept instead of money?', 'Write the instructions that come with the smallest purchase.', 'Show one customer changing their mind at the counter.']],
  ['wonder', 'Concrete detail',
    ['The sea sends an inspector to examine a town’s public fountains.', 'The moon sends an apprentice to help light a railway platform.', 'A mountain sends someone to collect a debt from a cobbler.', 'The wind sends a representative to a meeting about street signs.'],
    ['What detail betrays the visitor before they introduce themselves?', 'Write the first misunderstanding, and the small gesture that resolves it.', 'Show what the visitor has brought as a gift.', 'Describe the visit through the eyes of the person making the tea.']],
  ['wonder', 'Surprise',
    ['An ordinary bus ticket lets its owner travel to a season instead of a place.', 'A public telephone rings only when someone in the future has a very small question.', 'A door in a laundromat opens onto the same room, exactly one song later.', 'A street map includes one road that moves each time someone laughs.'],
    ['Show someone finding a practical use for this.', 'Write the complaint of a person who has used it for years.', 'What is the first rule printed in the instructions?', 'Describe the moment a newcomer stops being surprised.']],
  ['play', 'Comic voice',
    ['The pigeons at a railway station have appointed a complaints officer.', 'The squirrels in a public park have hired a landscape architect.', 'The crows outside a bakery have chosen a union representative.', 'The ducks at a boating lake have employed a safety inspector.'],
    ['Write their first official notice.', 'What is the first request they consider unreasonable?', 'Write the minutes of a meeting that goes slightly wrong.', 'Let one very ordinary human object cause a diplomatic incident.']],
  ['play', 'Dialogue',
    ['A hotel towel decides it would make an excellent flag.', 'A shopping trolley applies for a position in a marching band.', 'A traffic cone wants to be considered for a role in the ballet.', 'A café spoon believes it should conduct the orchestra.'],
    ['Write its audition.', 'Give it one surprisingly persuasive argument.', 'Write a reference from someone who has worked alongside it.', 'Show the moment its usual employer discovers the plan.']],
  ['play', 'Tone',
    ['A village introduces a tax on dramatic entrances.', 'A café starts charging extra for cryptic remarks.', 'A library issues a fine for returning a book with a better ending.', 'A railway station requires a permit for meaningful glances.'],
    ['Write the first appeal.', 'Show the clerk trying to explain the rule to a regular customer.', 'Write a loophole that makes the rule almost useless.', 'Describe a person who is delighted by this development.']],
  ['play', 'Scale',
    ['Two neighbors negotiate the ownership of a particularly good patch of shade.', 'Two rival bakeries dispute the exact boundary of a delicious smell.', 'Two gardeners claim responsibility for a weed that has become locally famous.', 'Two street musicians both claim to have discovered the same useful silence.'],
    ['Write the treaty.', 'Let an uninvolved passerby propose the solution.', 'Write one absurdly specific clause in their agreement.', 'Show the tiny detail that finally changes the argument.']],
  ['scene', 'Subtext',
    ['At a late-night diner, someone lays a clean napkin at an empty place.', 'In a railway waiting room, someone moves a chair away from the draught.', 'At a community kitchen, someone quietly puts aside the last orange.', 'On the last ferry, someone keeps a seat out of the rain.'],
    ['Show who notices first. Keep the reason unspoken.', 'Let two people talk about something else while this happens.', 'Describe the scene through three sounds.', 'Write the moment someone accepts what is being offered.']],
  ['scene', 'Observation',
    ['Two strangers shelter beneath the awning of a closed florist.', 'Two people wait for the lights to come back on in a laundromat.', 'A bus driver and the last passenger wait for a fallen branch to be moved.', 'Two market traders wait for a sudden shower to pass.'],
    ['Let them discover a small thing they both know how to do.', 'Begin with an awkward practical question.', 'Show their conversation changing because of one object.', 'End when one of them no longer needs to stay.']],
  ['scene', 'Omission',
    ['A caretaker prepares a hall for an event that needs only three chairs.', 'A cook makes a dish that has not appeared on the menu for years.', 'A shopkeeper puts a familiar object in the window with no price attached.', 'A tailor leaves one completed garment hanging beside the open door.'],
    ['Write the arrival of the first visitor. Explain nothing beforehand.', 'Show what happens through the hands of the person doing the work.', 'Let one question remain unanswered at the end.', 'Find the detail that tells us this matters.']],
  ['scene', 'Sensory detail',
    ['A baker unlocks the shop after a night of heavy snow.', 'A projectionist arrives early to test a newly repaired projector.', 'A gardener opens the greenhouse after the first warm night of spring.', 'A bus driver takes a newly repaired vehicle out before the city wakes.'],
    ['Describe the first minute without naming an emotion.', 'Let one familiar sound be unexpectedly absent.', 'Find three details that make the place feel inhabited.', 'End with the first other person arriving.']],
  ['voice', 'Address',
    ['A kettle writes to the person who always leaves just before it boils.', 'A park bench addresses the person who keeps repainting it.', 'A pair of boots writes to the person who has begun taking the long way home.', 'A kitchen window speaks to the person who opens it in every season.'],
    ['Give it one request it is almost embarrassed to make.', 'Let it begin with a practical complaint.', 'Write its opening three lines. Let affection arrive indirectly.', 'Let it mention something its owner has never noticed.']],
  ['voice', 'Perspective',
    ['A weather presenter has been asked to forecast the mood of an empty theater.', 'A sports commentator describes two people assembling a flat-pack table.', 'A tour guide introduces visitors to a very ordinary family kitchen.', 'A restaurant critic reviews a picnic prepared by a committee of children.'],
    ['Write the first paragraph in complete seriousness.', 'Let one detail make the speaker forget their professional tone.', 'Give the speaker one unexpected area of expertise.', 'End with a sentence the speaker did not intend to say.']],
  ['voice', 'Form',
    ['Write a receipt for an afternoon that went better than expected.', 'Write a packing list for a journey to a place that keeps changing its name.', 'Write a maintenance notice for a small, stubborn hope.', 'Write a customs declaration for someone returning from an unusually vivid dream.'],
    ['Include one item that needs a footnote.', 'Keep the language practical until the final line.', 'Let one detail suggest a person behind the paperwork.', 'Leave something conspicuously unlisted.']],
  ['voice', 'Character',
    ['A retired street magician is teaching a new apprentice to make tea.', 'A harbor pilot is explaining a familiar route to someone who has never seen the sea.', 'A costume maker is showing a new assistant where the buttons are kept.', 'A radio host is teaching a volunteer how to recognize a useful silence.'],
    ['Write the advice that sounds least important at first.', 'Let the lesson turn on one small mistake.', 'Give the teacher a phrase they keep returning to.', 'Let the apprentice notice something the teacher no longer sees.']],
  ['agency', 'Choice',
    ['Someone is offered a key that opens one door, but they must choose which door before trying it.', 'Someone wins enough time to do one ordinary task without hurrying.', 'Someone receives a ticket for a journey they can interrupt at any stop.', 'Someone is allowed to change one small rule in a place they use every day.'],
    ['Show the choice through an action rather than an explanation.', 'Let their first thought differ from what they finally do.', 'Write the moment they decide the smallest option is enough.', 'Let another person offer a suggestion they are free to decline.']],
  ['agency', 'Reframing',
    ['A village can save one familiar sound from the construction of a new square.', 'A neighborhood is choosing the first thing to plant in a shared garden.', 'A night school lets its students rename one room.', 'A community café asks its regulars to invent a new house rule.'],
    ['Give the quietest person a suggestion nobody expected.', 'Let a practical objection lead to a better idea.', 'Write the argument for something small and easily overlooked.', 'Show the choice being put into practice.']],
  ['agency', 'Boundaries',
    ['A character is asked to lend their favorite tool to someone they have just met.', 'A character is invited to join a performance that has already begun.', 'A character is offered a job they could do well but do not particularly want.', 'A character is asked to take the lead on a route they usually walk alone.'],
    ['Give them a third option between a simple yes and no.', 'Let them ask one question before deciding.', 'Show them choosing without making anyone a villain.', 'Write a reply that is both clear and kind.']],
  ['agency', 'Movement',
    ['A character takes a familiar walk with permission to turn back whenever they like.', 'A character begins clearing a workbench with no obligation to finish today.', 'A character enters a public workshop where nobody is expected to be good at anything.', 'A character sits down to mend something that does not need to look new afterward.'],
    ['Show the first action small enough to take.', 'Let them stop at a point they choose for themselves.', 'End with something they can return to tomorrow.', 'Find the moment the task becomes their own.']],
  ['gentle', 'Attention',
    ['Describe a windowsill where something has enough light.', 'Describe a table with room for one more cup.', 'Describe a pocket that contains one useful thing.', 'Describe a small garden just after someone has watered it.'],
    ['Stay with three concrete details. They do not need to mean anything else.', 'Let the last line be a sound.', 'Write only what could be noticed from where you are standing.', 'Five lines are plenty; one is also enough.']],
  ['gentle', 'Ease',
    ['Invent a café where it is perfectly acceptable to sit without ordering yet.', 'Invent a workshop where unfinished things have their own comfortable shelf.', 'Invent a library where every chair has been chosen by the person who uses it.', 'Invent a waiting room where nobody is late.'],
    ['Describe one small rule that makes the place welcoming.', 'Show a newcomer finding somewhere to put their bag.', 'Let someone offer something without requiring an answer.', 'Write the notice beside the door.']],
  ['gentle', 'Small scale',
    ['A plant has grown one new leaf overnight.', 'A mended sock comes back from the washing basket.', 'A familiar cup is warm again.', 'A small lamp is switched on in an otherwise quiet room.'],
    ['Give this event three lines of your attention.', 'Describe it as someone might notice it for the first time.', 'Let an ordinary verb carry the final line.', 'You can write a sentence, a list, or a few fragments.']],
  ['gentle', 'Permission',
    ['Imagine a tiny holiday for things that usually work without being thanked.', 'Imagine an afternoon that has no need to become a story.', 'Imagine a bench placed exactly where a walk becomes long.', 'Imagine a room where a person can put down what they are carrying.'],
    ['Choose one object and stay with it for a few lines.', 'Describe the light without explaining how anyone feels.', 'Let the scene finish before anything needs to happen.', 'Begin with the smallest detail you can see.']],
];

export function composePrompt({ category = 'all', existing = [] } = {}, random = Math.random) {
  const used = new Set(existing.map(p => typeof p === 'string' ? p : p.text));
  const eligible = families.filter(f => category === 'all' || f[0] === category);
  const candidates = [];
  for (const [kind, skill, situations, invitations] of eligible) {
    for (const situation of situations) for (const invitation of invitations) {
      const text = `${situation} ${invitation}`;
      if (!used.has(text)) candidates.push({ text, category: kind, skill });
    }
  }
  if (!candidates.length) return null;
  const prompt = candidates[Math.min(candidates.length - 1, Math.floor(random() * candidates.length))];
  return { ...prompt, id: `composed-${uid()}`, source: 'generated', method: 'composed', followup: 'Find one detail you would like to keep. Give it a little more room.' };
}
