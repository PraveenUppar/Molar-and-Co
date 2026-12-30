# Nano Banana prompts for Molar & Co

13 pictures, all of them on the site. Use these prompts to replace one. The big tooth in the opening is live 3D, so it needs no picture.

**How to use your pictures**

1. Save each one in `assets-original/images/` with the exact name in its heading (png, jpg or webp). Or save them with any name and ask Claude to name them.
2. Run `npm run images`. It resizes them, puts them on the site and lists any it could not find.

Set the aspect ratio in Nano Banana and download the largest size.

**If you only make a few, make them in this order:** the three people, then the reception, then the objects.

---

## Part 1: the people (4:5)

Make `person-ananya` first. When you love it, attach it to the other two prompts so the light and background match.

### 1. `person-ananya`

```
High-end editorial studio portrait, vertical 4:5. A fictional Indian woman dentist, about 38, shoulder-length dark wavy hair tucked behind one ear, small silver earrings. She wears a modern collarless clinic tunic in deep plum purple, crisp and well fitted. She sits side-on on a simple stool and turns her head to the camera with a relaxed, confident half smile. Seamless soft lilac background (#BDB1EC), completely plain. Large soft light from the left, gentle shadow on the right side of her face, a thin rim of light on her hair. Framed from the waist up, face in the upper third, plenty of empty lilac space above her head. 85mm lens, sharp eyes, natural skin texture with visible pores, no heavy retouching. Fashion magazine quality. No white coat, no stethoscope, no mask, no tools, no text, no logo.
```

### 2. `person-rohan`: attach `person-ananya`

```
Use the attached photo only as a guide for light, background colour, framing and the plum clinic tunic. Photograph a different fictional person: an Indian man dentist, about 45, short black hair with grey at the temples, neat short beard, thin round metal glasses. He stands facing slightly right with his arms loosely crossed and looks at the camera with a warm closed-mouth smile. Same seamless lilac background (#BDB1EC), same large soft light from the left, same framing from the waist up, vertical 4:5. Natural skin texture. No white coat, no tools, no text, no logo.
```

### 3. `person-meera`: attach `person-ananya`

```
Use the attached photo only as a guide for light, background colour, framing and the plum clinic tunic. Photograph a different fictional person: an Indian woman dentist, about 31, black hair in a low sleek bun, no jewellery. She leans forward slightly with her elbows on her knees and hands clasped, laughing naturally at something just off camera. Same seamless lilac background (#BDB1EC), same large soft light from the left, same framing from the waist up, vertical 4:5. Natural skin texture. No white coat, no tools, no text, no logo.
```

---

## Part 2: the clinic

### 4. `space-reception` (16:9), fills the whole screen

```
Architectural interior photograph, wide 16:9. The reception of a small, beautifully designed modern dental clinic in Bengaluru, India. Smooth curved walls in off-white plaster with a very slight pearl sheen. A long, low, rounded reception desk in pale lilac lacquer in the left third. Behind it, a tall arched opening leads to a softly lit corridor. On the right, a deep plum velvet bench follows the curve of the wall, beside one large potted palm. Pale terrazzo floor. Soft morning daylight from a skylight above, long gentle shadows. Calm, quiet and expensive but believable. Eye level, 24mm lens, perfectly straight verticals, everything in focus. No people, no text, no sign, no logo, no television.
```

### 5. `space-room` (4:3): attach `space-reception`

```
Same clinic as the attached photo, same materials and light. Architectural interior photograph, 4:3. One private treatment room. A sculptural dental chair in deep plum leather stands in the centre, seen from the side. Curved off-white plaster walls with a pearl sheen, a rounded lilac cabinet, pale terrazzo floor. A slim dental lamp on its arm above the chair. A tall window with a thin white curtain on the right, greenery outside, soft daylight. Very tidy, nothing on the counters. Eye level, 28mm lens, straight verticals. No people, no text, no logo.
```

---

## Part 3: the treatments (4:5)

Eight objects on plain coloured backgrounds, like a product catalogue. Make `object-checkup` first and attach it to the rest, so they look like one set. **Make all eight or none**, because they sit side by side.

### 6. `object-checkup`

```
Luxury product photograph, vertical 4:5. A round dental mouth mirror with a long polished steel handle, standing upright and tilted slightly, floating in the centre of the frame. The mirror reflects a soft white light. Seamless plain pale lavender background (#E9E6F1), soft shadow behind. Large soft studio light from the left, crisp highlights on the steel. The object fills about half of the height, with generous empty space all round. Extremely sharp, high-end cosmetics advertising style. No hands, no text, no logo.
```

### 7. `object-cleaning`

```
Same studio, light and framing as the attached photo. A single glossy white porcelain molar tooth floating in the centre while a clear ribbon of water wraps around it in mid-air, with a few suspended droplets. Seamless plain pale ice blue background (#CFE3EA). Frozen motion, extremely sharp, high-end cosmetics advertising style, vertical 4:5. No hands, no text, no logo.
```

### 8. `object-filling`

```
Same studio, light and framing as the attached photo. A single glossy white porcelain molar tooth seen from slightly above, with a small smooth hollow in its top. A small pearl-like drop of glossy cream-coloured material hangs just above the hollow, about to fill it. Seamless plain pale coral pink background (#FFD9D1). Extremely sharp, high-end cosmetics advertising style, vertical 4:5. No hands, no blood, no decay, no text, no logo.
```

### 9. `object-rootcanal`

```
Same studio and framing as the attached photo. A molar tooth with two roots made of perfectly clear polished glass, floating in the centre. Inside it, the nerve is a smooth glossy coral-red shape with one thin branch running down each root, glowing softly. Seamless plain deep plum purple background (#2C1239). Bright rim light along the glass edges. Extremely sharp, high-end jewellery advertising style, vertical 4:5. No hands, no text, no logo.
```

### 10. `object-wisdom`

```
Same studio, light and framing as the attached photo. A single glossy white porcelain wisdom tooth with short curved roots, lying on its side on a small round pedestal of polished cream stone. Seamless plain warm sand background (#E6DCCB), soft shadow. Extremely sharp, high-end jewellery advertising style, vertical 4:5. No hands, no blood, no text, no logo.
```

### 11. `object-braces`

```
Same studio, light and framing as the attached photo. A row of four glossy white porcelain front teeth in a gentle curve, floating in the centre, with small polished steel braces brackets joined by one fine steel wire that curls away elegantly at the end like a piece of jewellery. Seamless plain soft violet background (#D9D3EA). Extremely sharp, high-end jewellery advertising style, vertical 4:5. No gums, no lips, no hands, no text, no logo.
```

### 12. `object-implant`

```
Same studio, light and framing as the attached photo. A dental implant in three parts floating in a vertical line with small gaps between them: a glossy white porcelain crown on top, a small polished titanium connector in the middle, and a threaded titanium screw below. Seamless plain cool silver-grey background (#D0D3DD). Crisp highlights on the metal threads. Extremely sharp, high-end watch advertising style, vertical 4:5. No hands, no text, no logo.
```

### 13. `object-whitening`

```
Same studio, light and framing as the attached photo. A single perfect glossy white porcelain front tooth standing among a few large real pearls of different sizes, all with a soft pink and green pearl shimmer. Seamless plain near-white background with a hint of lilac (#F7F6FB), soft shadows. Extremely sharp, high-end jewellery advertising style, vertical 4:5. No hands, no text, no logo.
```

---

**Check each picture:** hands have five fingers, there is no strange lettering, and the background is one plain colour that matches the code in the prompt.
