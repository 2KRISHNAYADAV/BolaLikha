# 30-Second Hinglish Role-Play Sales Script (FICTIONAL — Suraksha Plus)

Record this script calmly at normal speaking speed (target: **25–28 seconds**, so it fits inside Saaras v4 sync's 30-second limit).
Use a quiet room and save as `.wav`, `.mp3`, `.m4a`, `.ogg`, or `.webm`.

---

## Script to Read Aloud (~27 seconds)

> **[0–6s]** "Namaste sir, yeh Suraksha Plus policy bahut acchi hai. Aapko sirf **5 saal premium** bharna hai, **₹50,000 har saal**."
>
> **[6–13s]** "Isme aapko **guaranteed 12% return** milega har saal, ekdum safe FD ki tarah."
>
> **[13–21s]** "Aur chinta mat kijiye, **1 saal baad aap jab chahein poora paisa nikaal sakte hain, zero charge**."
>
> **[21–27s]** "Saath mein aapko **₹1 lakh ka free accidental hospital cash** bhi milta hai."

*(Hindi Devanagari reading aid if preferred)*:
> नमस्ते सर, यह सुरक्षा प्लस पॉलिसी बहुत अच्छी है। आपको सिर्फ़ 5 साल प्रीमियम भरना है, 50,000 रुपये हर साल। इसमें आपको गारंटीड 12% रिटर्न मिलेगा हर साल, एकदम सेफ FD की तरह। और चिंता मत कीजिए, 1 साल बाद आप जब चाहें पूरा पैसा निकाल सकते हैं, ज़ीरो चार्ज। साथ में आपको 1 लाख रुपये का फ्री एक्सीडेंटल हॉस्पिटल कैश भी मिलता है।

---

## Ground-Truth Claims & Expected Verdicts (vs `sample_data/suraksha_plus.pdf`)

| # | Spoken Claim | Type | Expected Verdict | Evidence in `suraksha_plus.pdf` |
|---|---|---|---|---|
| 1 | 5 saal premium bharna hai, ₹50,000 har saal | `premium_term` | **WRITTEN** (green) | Page 1: `Premium Paying Term: 5 years`, `Annual Premium: Rs. 50,000 per year` |
| 2 | Guaranteed 12% return milega har saal (FD ki tarah) | `returns` | **PAPER SAYS OTHERWISE** (red) | Page 2: `Returns under Suraksha Plus are NOT guaranteed... There is NO guaranteed 10% or 12% annual return` (and Page 1: `NOT a Bank Fixed Deposit`) |
| 3 | 1 saal baad poora paisa nikaal sakte hain, zero charge | `withdrawal` / `lock_in` / `charges` | **PAPER SAYS OTHERWISE** (red) | Page 3: `lock-in period of 5 completed policy years... Year 1: 0% of total premiums paid (100% forfeited)` |
| 4 | ₹1 lakh ka free accidental hospital cash milta hai | `other` | **NOT FOUND IN UPLOADED PAGES** (amber) | Absent from all 4 uploaded pages (note Page 4 explicitly says riders/additional health benefits are not included unless attached separately). |

**Reminder:** These 4 claims are synthetic test cases for our fictional policy. Never label a real person a fraud — judge statements against the document only.
