// Each question is about a feature the writer can see in the selected line.
function quote(text) {
  const phrase = text.trim().replace(/[.,;:!?]+$/u, '') || text.trim();
  return '“' + (phrase.length > 90 ? phrase.slice(0, 89).trimEnd() + '…' : phrase) + '”';
}

export function pieceLines(notes, draft) {
  const result = [];
  for (const [source, text] of [['Notes', notes], ['Draft', draft]]) {
    text.split('\n').forEach((line, index) => {
      if (line.trim()) result.push({ key: source + index, label: source + ' · ' + (index + 1), text: line.trim() });
    });
  }
  return result;
}

export function workshopQuestions(lines, line, focus) {
  if (!line) return [
    'What did you notice today that you almost mentioned to someone? Put down the detail as you remember it.',
    'Is there a sentence someone said that you can still hear in their voice? Start with their exact words.',
    'Which ordinary thing would you recognize as belonging to one particular person? What gives it away?',
    'What have you been trying to put into words lately? Write the clumsy version first.',
  ];
  const text = line.text;
  const words = text.match(/[\p{L}\p{N}]+(?:['’–-][\p{L}\p{N}]+)*/gu) || [];
  const tail = quote(words.slice(-Math.min(3, words.length)).join(' ') || text);
  const questions = [];
  if (focus === 'revise') {
    const turn = text.match(/\b(but|until|except|although|because)\b/i);
    if (turn) questions.push('Read across “' + turn[0] + '”, then pause just before it. Which reading gives the turn more weight? Try that line break.');
    if (words.length >= 5) questions.push('Cover the ending, ' + tail + '. Read the line aloud. Which of those words do you actually want back?');
    if (words.length === 1) questions.push('Try ' + quote(text) + ' alone on the page, then at the end of a longer line. Where does it carry more weight?');
    if (words.length > 1) questions.push('Say the line as you would to someone across the table. Which word changes first? Try that version beside the original.');
    questions.push('Where do you want the reader to pause on ' + quote(text) + '? Try the line with that much silence around it.');
  } else {
    const speech = text.match(/[“"]([^“”"\n]+)[”"]/u);
    const remembered = text.match(/\b(?:I miss|I remember)\s+(.+?)(?:[.;!?]|$)/i);
    const comparison = text.match(/\blike\s+(?:a|an|the)\s+(.+?)(?:[,.;!?]|$)/i);
    const contrast = text.match(/\bbut\s+(.+?)(?:[.;!?]|$)/i);
    if (focus === 'develop') {
      if (speech) questions.push('When you hear ' + quote(speech[1]) + ', which word gets the emphasis? What was the speaker doing as they said it?');
      if (remembered) questions.push('What is the smallest thing about ' + quote(remembered[1]) + ' that someone else might remember differently? Put your version on the page.');
      if (/\b(?:still|always) (?:\p{L}+s|set|make|keep|wear|go|wait|leave|walk|use)\b/iu.test(text))
        questions.push('What changed around this habit while the habit stayed the same? Put one detail from before beside one from now.');
      if (comparison) questions.push('What made you think of ' + quote(comparison[1]) + '? Try a line that lets the reader hear, see, or feel the resemblance.');
      if (contrast) questions.push('You turn toward ' + quote(contrast[1]) + '. What detail made the first half of the line stop feeling true?');
      const relative = text.match(/\bmy (father|mother|dad|mom|brother|sister|grandfather|grandmother)\b/i);
      if (relative) questions.push('What small gesture would let you recognize your ' + relative[1].toLowerCase() + ' in this poem before you named them?');
      questions.push('Which part of ' + quote(text) + ' made you want to write it down? Stay with that part for one more line.');
      questions.push('If someone had been there beside you, what could they have seen or heard that this line leaves out?');
    } else {
      if (speech) questions.push('After ' + quote(speech[1]) + ', who moves first? Try the movement as the next line.');
      if (text.endsWith('?')) questions.push('Who would hesitate before answering this question? Give that hesitation a line of its own.');
      if (contrast) questions.push('Take ' + quote(contrast[1]) + ' as the start of the next line. What follows if you let that thought finish?');
      const earlier = lines.filter(other => other !== line && other.key.startsWith('Draft') && other.text !== text);
      if (earlier.length) questions.push('Bring something from ' + quote(earlier[0].text) + ' back after this line. What would read differently the second time?');
      questions.push('Let the next line begin with ' + tail + '. Where does the repetition take you?');
      questions.push('Stay one beat longer. What happens just after ' + quote(text) + '? Try the first thing that moves or makes a sound.');
    }
  }
  return questions;
}
