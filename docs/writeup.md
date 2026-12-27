# Kept: a page that keeps them, and a month of care in their name

*Subtitle: The first families PetFinder.my made are now saying goodbye. This gives them a way back.*

## The people nobody has asked

PetFinder.my has been finding homes for animals since 2008. Dogs and cats live perhaps ten to fifteen years, so many of the first ones it placed are old now, or gone. Their owners already trust the site, and already know what a rescue animal can be. But the site is built for the day an animal is found, not the day it is lost.

People who lose a pet look for something to do with the love that is left. Friends want to send something and do not know what. Kept gives both of them one small, real thing: a month of care for an animal still waiting, given in the name of the one they lost.

## What it does

1. **Make a page.** A name, a photo, a few lines about what they were like. The form *is* the page: it takes its ground colour from the photo as soon as you add it. It is free, has no advertising, needs no account, and is finished before money is mentioned.
2. **Meet one who is waiting.** Only if the owner presses the button. Kept reads their words and finds an animal with a similar *character*, never a similar face. Someone writes "She hid under the sofa whenever visitors came." Kept answers with Milo, whose rescuer wrote "Shy but once warmed up to the person, very manja."
3. **Give a month.** RM30, the unit SPCA Selangor already uses. Payment is simulated here.
4. **Friends join.** The page has a private link. Instead of flowers, a friend adds a month and a line.
5. **When that animal finds a home, the next month passes to another.** A year later the page shows the faces of those its months reached.

English, Malay and Chinese are built in. It works with no photo and with one short sentence.

**What it refuses to do.** It never says "replacement" or "looks just like". It does not suggest adopting. Yearly letters are off until the owner turns them on. It does not show how long an animal is predicted to wait, because that would turn grief into pressure.

## The model: from what people write to what they mean

Rescuers name character: "shy", "manja". Grieving owners describe it: "He waited at the gate until all of us were home." A word list reads the first kind well and the second badly, so this is the gap the model has to close.

It marks seven traits, sentence by sentence, in three languages: shy, affectionate, playful, calm, clever, loyal, sociable. The owner's own sentence is returned as the reason, so every match can be checked by eye.

- **Teacher.** Three multilingual-e5-base models, trained on 2,806 labelled texts and then used to label 21,972 unlabelled listing sentences.
- **Student.** Six layers of a 12-layer multilingual MiniLM, trained on the teacher's soft labels. Vocabulary cut to the words people use in the three languages, 8-bit weights: **25.5 MB**, against about 470 MB for the original. It runs in the maker's browser. Friends who visit download no model.

| Macro F1 (95% interval) | Word list | Kept, as shipped | Teacher |
|---|---|---|---|
| Sentences by real rescuers not seen in training (280) | 0.73 (0.60 to 0.81) | 0.79 (0.64 to 0.87) | 0.74 (0.63 to 0.81) |
| Owners' memories, sealed set (240) | 0.34 (0.26 to 0.40) | **0.74 (0.68 to 0.79)** | 0.76 (0.70 to 0.81) |

On rescuers' own writing the word list is nearly as good, and we cannot claim a difference. On memories it is not close. When a memory shows no trait, Kept still names one 10% of the time.

**How the numbers were made.** Listing sentences come from the 2019 PetFinder data and were split by rescuer. The owners' memories were written by an AI, because we had no permission to use real ones; the test memories were written separately and opened only after the model was frozen. Training again from scratch in the public notebook gave 0.75 and 0.77 before 8-bit conversion; the table keeps the shipped model's scores. We tried two word lists and show the better one in each row (0.73 and 0.23 for the notebook's list, 0.50 and 0.34 for the app's). Labels were also made by AI models reading a written rubric. A second, independent labelling of the 280 real sentences agreed at macro F1 0.95. So read the first row as evidence on real writing, and the second as a stand-in until real owners use it.

**Where it fails.** Irony: "Everyone told us he would be a good guard dog. He slept through two break-ins" is still read as loyal. Hints: "She opened the fridge by herself" gets no trait. Then Kept says so plainly and introduces an animal without claiming a likeness. "Meet someone else" is always there.

**Does character matter?** For 150 sealed memories we showed the animal chosen by Kept, by the word list and at random, shuffled and unlabelled, and asked whose line was most like the pet. Two AI judges chose Kept's animal in 58% and 43% of cases, the word list's in 30% and 19%, and the random one in 14% and 9%. We then gave six more AI judges a persona each, such as a nurse whose cat died six weeks ago, a rescue volunteer and a sceptical donor, and fixed the scoring before reading any answer. On average they chose Kept's animal in 50% of cases, the word list's in 24% and the random one in 9%, and all six ranked them in that order. They said "none is close" 26% to 52% of the time. All eight judges are AI models, not grieving people.

**Who gets chosen.** Among near ties, animals whose past listing went unadopted for 100 days come first. Money goes to a shared fund, so an appealing photo does not take food from another animal.

## Money

| | Where it goes | Price |
|---|---|---|
| A month of care | Shared fund for animals still waiting | RM30 |
| The keepsake: twelve photos and a printed booklet | **Running PetFinder.my** | RM39 once |

Two streams, so nobody has to take a cut from a donation. The keepsake answers a different wish, to keep something, and pays for the site itself.

**Per 1,000 visitors to a page:**

| | Gifts | Average | Raised | Payment fees |
|---|---|---|---|---|
| Low | 2 | RM30 | RM60 | about RM3 |
| Middle | 16 | RM60 | RM960 | about RM22 |

The middle row uses 1.6%, the share of visitors who give on large US nonprofit sites (M+R Benchmarks 2026). It is not a Malaysian figure, and grief pages may differ in either direction. We leave keepsake sales out because we have no evidence for a rate.

**Running cost.** Pages, model and photos are static files plus one small database on Cloudflare. The paid plan is US$5 a month, and includes 10 million requests. So 1,000 visitors cost at most US$5, and 100,000 in a month still cost US$5. There is no AI bill, because the model runs on the visitor's device. Someone making a page downloads about 23 MB compressed, once; on a slow line a word list answers instead.

**How long does a month last?** Using the 2019 adoption-speed classes, a page funded for a full year would see a middle value of 3 to 5 animals find homes, depending on how long the 28% still waiting at 100 days go on waiting. The data does not say, so this is a range.

## Putting it on PetFinder.my

- One link in the owner's account ("In memory"), and a QR card for vets and pet cremation services.
- The listing data it needs is already there: name, photo, description. Rescuers do nothing new.
- The fund, the eligible rescuers and the payout check stay in PetFinder.my's hands.
- Before launch: a real payment provider, automatic photo and text checks (today there is only a report button), and conversations with owners of different faiths about the wording.

## What came before

Memorial pages that support rescue exist; The Pet Memorial in the US has run for years. What we have not seen is the link to one local animal, chosen by character, with the month handed on when that animal finds a home.

## Built with

Claude Code wrote most of the code, the training sentences, the labels and the translations under my direction. Tompok, the cat on the example page, is imaginary and her photos were made with Z-Image-Turbo. The rescue animals are past listings from the competition data, credited to PetFinder.my and shown as examples only.
