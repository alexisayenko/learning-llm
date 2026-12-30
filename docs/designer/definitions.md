# Neural network designer: definitions in the owner's words

The owner's source wording for the first four points of the Theory tab, kept in Russian
(2026-12-29). Since 2026-12-30 the tab has an En / Ru switch with five points; its Russian text
follows the English points and reuses this phrasing, and lives in the page source
([`index.html`](../../designer/index.html)).

1. «Функция — математическое понятие, описывающее взаимоотношения между числами: каждому x отвечает ровно один y.» (lightly refined wording)
2. «Самое простое отношение — линейная зависимость: равные шаги по x дают равные шаги по y.» (lightly refined wording)
3. As dictated:

   > На конечном отрезке любой непрерывный график можно приблизить сколько угодно точно в виде последовательности прямых.

   Standard term: piecewise linear approximation.
4. «Нейрон с одним входом — это композиция линейной функции (прямой на плоскости) и функции, добавляющей нелинейность. Её называют функцией активации нейрона.» (lightly refined wording)

### Candidates for the Theory tab (not on the site)

The owner finds this wording a bit complex, so it stays here for now (2026-12-29).

> Почему в нейроне линейная функция. Её достаточно: вместе с функцией активации из многих изломов собирается любая непрерывная кривая на конечном отрезке (пункт 3). В ней только сложение и умножение. И нейрон легко обучать, потому что сразу видно, как каждый вес влияет на ответ.

Tensor, in the owner's words, lightly edited (2026-12-29):

> В нейросетях и программировании вместилище чисел называют тензором. Число его измерений называют рангом.
>
> 1. Ранг 0: одно число; в математике и коде «скаляр».
> 2. Ранг 1: список чисел; вектор, в программировании одномерный массив.
> 3. Ранг 2: таблица; матрица, в программировании двумерный массив.
> 4. Ранг 3: «куб»; у дата-сайентистов data cube, в программировании трёхмерный массив.
