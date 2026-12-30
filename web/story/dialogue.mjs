// The shot holds at "at". Allow a glance at the speaker, then enough time
// for either a string of short words or a few long ones.
function line(at,speaker,text) {
  const read = Math.max(text.length / 15, text.split(' ').length / 3)
  const seconds = Math.max(3, Math.ceil((.65 + read) * 10) / 10)
  return {at,speaker,text,seconds}
}

// Pip’s lines are his thoughts. The people hear his three notes.
export function dialogueFor(cut, {lotus,relay,salvaged} = {}) {
  switch (cut.id) {
    case 'opening':
      return [
        line(2.95,'Kayal','Mullai! Look who’s back in your garden!'),
        line(3.25,'Ilango','Pip! Kayal, where’s the mango we saved him?'),
        line(3.25,'Kayal','On your chin, Ilango.'),
        line(3.8,'Mullai','Welcome home, little sunbird. Oh, look at that hole in your nest.'),
        line(4.35,'Mullai','See the twig on the path, Pip? The one with the red leaf?'),
        line(4.35,'Mullai','Weave it into the gap. Give me a whistle when you’re done.'),
      ]
    case 'reply':
      return [
        line(4.55,'Mullai','Still a little flat? And I’ve been practising all winter.'),
        line(4.55,'Mullai','Hear that knocking? Branches keep hitting the garden gate.'),
        line(4.55,'Mullai','Fly up to the falls, Pip. See what’s breaking loose.'),
      ]
    case 'memory':
      return [
        line(1.6,'Narrator','Years ago, after a storm, Mullai found Pip under the old tree.'),
        line(3.1,'Mullai','There. My best basket and my softest cloth.'),
        line(5.2,'Mullai','Pip? Is that your name, then?'),
      ]
    case 'torrent':
      return [
        line(1.4,'Pip','Whole branches! And the river goes right past the children’s house.'),
        line(3.15,'Pip','That long grass on the bank could tie my nest down in this wind.'),
      ]
    case 'duet':
      return [
        line(.65,'Kayal','I’ll do the first two. Ready, Ilango?'),
        line(3.7,'Ilango','It came out sideways again.'),
        line(3.7,'Kayal','It’s getting closer.'),
        line(5.1,'Ravi','Off to the rice fields. Save me the crispy bit at supper.'),
        line(5.65,'Kayal','Promise you’ll be home, Appa?'),
        line(6.5,'Ravi','I promise. Pip, will you see how far the river’s risen?'),
        line(6.5,'Ravi','You can see all the way to the village from the palace roof.'),
        line(7.2,'Kayal','If you go by the lake, could you get two pink lotuses?'),
        line(7.2,'Kayal','One for my hair and one for Appa’s hat.'),
      ]
    case 'valley':
      return [
        ...(lotus ? [line(.85,'Pip','The big one’s for the hat.')] : []),
        line(2.8,'Leela','Pip, come look. See that strip of water in Ravi’s fields?'),
        line(5.1,'Leela','I walked that way to tend the palace roses this morning.'),
        line(7.45,'Pip','Only Mullai’s garden is dry. All that room behind the gate.'),
        line(8.5,'Leela','Fetch Dev at the temple. Show him the river steps.'),
        line(8.5,'Leela','If the water’s past his mark, he’ll ring the warning bell.'),
      ]
    case 'bell':
      return [
        line(.68,'Dev','You’ve cleared the moss, Pip. The water’s over the mark!'),
        line(5.55,'Dev','Two strokes. My sister Tara will take the ferry out.'),
        line(7.1,'Dev','By morning the pass will close. No crossings for weeks.'),
        line(7.9,'Dev','Can you lead Ravi and his crew up out of the rice fields?'),
        line(8.8,'Dev','Or I can ring three more times. They’ll know to climb.'),
      ]
    case 'workers':
      return [
        line(2.35,'Ravi',relay ? 'Three bells! Is everyone up here?' : 'Good eyes, Pip. I couldn’t see the break through the rice.'),
        ...(lotus && !relay ? [line(2.55,'Ravi','A lotus in my hat. I know whose idea that was.')] : []),
        line(4.35,'Ravi','There goes our way home.'),
        line(5.05,'Ravi','We’re safe up here. But look where Balu and Asha are stranded.'),
        line(5.9,'Ravi','Call Tara over. Circle their roof so she can find them.'),
      ]
    case 'channel':
      return [
        line(3.7,'Balu','Got you, Asha. Sit here beside me.'),
        line(4.35,'Tara','Can you see the jetty, Pip? Fly ahead. I’ll follow.'),
      ]
    case 'rescue':
      return [
        line(3.9,'Asha','My turn, Balu. Give me your hand.'),
        line(4.85,'Balu','Funny. I’ve walked this jetty since I was five.'),
        line(7.95,'Kayal','Pip! Over here, by Uma’s red cloth!'),
        line(8.35,'Ilango','Try just the first two, Kayal. He’ll do the last one.'),
      ]
    case 'launch':
      return [
        line(1.15,'Tara','Stay low, you two. Feet flat on the boards.'),
        ...(lotus ? [line(1.8,'Kayal',relay ? 'I’ve got both flowers. Appa can have his when he gets home.' : 'Appa has a lotus just like mine. You’ll know his hat.')] : []),
        line(2.95,'Kayal','Will you go back for Appa?'),
        line(3.4,'Tara','As soon as you’re ashore. But I can’t row against this.'),
        line(4.15,'Tara','Pip, fetch Mullai at the gate. Her garden can take some water.'),
        line(4.15,'Tara','Get her up on the bank so she can see us.'),
      ]
    case 'bank':
      return [
        line(2.1,'Tara','Open the gate! Give the river somewhere else to go!'),
        line(3.55,'Mullai','If we let it all in now, the rush will tear out your tree.'),
        line(5,'Dev','If Tara wedges her oar in the rocks, we can open slowly.'),
        line(5.75,'Dev','The strain will snap it. It’s her only oar.'),
        line(6.15,'Mullai','Then Ravi can’t get home before the pass closes.'),
        line(8.32,'Mullai','The children will reach shore either way. You tell me, Pip.'),
      ]
    case 'brace':
      return [
        line(1.95,'Tara','There. It’s wedged in tight. I can hold her.'),
        line(2.75,'Mullai','Go untie your grass before it swells, Pip. Call us from the nest.'),
      ]
    case 'gate':
      return [
        line(2,'Mullai','Ready on your side, Dev?'),
        line(5.05,'Dev',salvaged ? 'Easy, Mullai. One notch at a time.' : 'All the way up, Mullai!'),
        line(11.7,'Kayal','I’m on the dock! Ilango, take my hand.'),
        line(12.8,'Tara',salvaged ? 'You carved it well, Dev. It held long enough.' : 'One trip left, Dev. I can still reach Ravi.'),
        line(14.65,'Dev',salvaged ? 'I’ll carve you another, little sister.' : 'Come back safe, Tara.'),
      ]
    case 'crossing':
      return [
        line(.85,'Tara','Last boat through the pass, Pip. Lead us to the children.'),
        ...(lotus ? [line(7,'Kayal',relay ? 'There. Now your hat has a flower too.' : 'You kept my flower!')] : []),
        line(7.32,'Ravi','Did anyone save me the crispy bit?'),
        line(7.32,'Ilango','I put a bowl over it. A heavy one.'),
      ]
    case 'fall':
      return salvaged ? [
        line(2.65,'Mullai','Look up, Pip. The roots held.'),
        line(5.5,'Ravi','Every evening, you two. I’ll whistle from here till the pass opens.'),
        line(6.55,'Pip','I’ll take my twig to the little tree beside them.'),
        line(10.8,'Kayal','Tara said her oar could hold up one more thing.'),
        line(12.7,'Mullai','Here, Pip. Tie your twig in with the grass you saved.'),
      ] : [
        line(5.45,'Mullai','I planted that tree the day I came to this island.'),
        line(6.55,'Mullai','Bring your twig up to the sapling, Pip. We’ll start again.'),
        line(11.95,'Mullai','Remember this basket? You used to sleep right here.'),
        line(12.75,'Mullai','Take a strand for your first stitch.'),
      ]
    case 'ending':
      return [line(3.8,'Ilango','Kayal. I did it.')]
    default:
      return []
  }
}
