// [minutes, goal, body, 'term: meaning | ...', [[question, CORRECT, wrong, wrong, wrong, why], ...], [[card front, back], ...]]
export default { 'programming-fundamentals-with-python': [
[8, 'Install Python, run a program and understand what happened.', `
A program is a list of instructions a computer follows exactly. Python is a good first language because its instructions read almost like English.
## Get set up
1. Download Python from python.org. On Windows, tick **Add Python to PATH**.
2. Install a code editor such as VS Code, or use Google Colab in a browser if your laptop is slow.
3. Create a file called hello.py.
## Your first program
| Code | What it does |
| print("Akwaaba!") | Shows the text on the screen |
| name = input("Your name? ") | Waits for typing and keeps it |
| print("Welcome,", name) | Shows text and a stored value |
Run it by typing *python hello.py* in the terminal. Python reads the file from top to bottom, one line at a time.
## When it breaks
Leave out a closing quote and you get a **SyntaxError**. The message gives a line number. Look at that line, then the one above it.
!key Errors are information, not failure. Professional programmers read them all day.
!tip Type every example yourself. Copying and pasting teaches your fingers nothing.
`, 'Interpreter: the program that reads and runs Python code | Syntax: the grammar rules of a language | Terminal: a window where you type commands', [
['What does input() do?', 'Waits for the user to type and returns the text', 'Prints text on the screen', 'Imports a file into Python', 'Ends the program at once', 'input() pauses the program and gives back whatever was typed, always as text.'],
['A SyntaxError on line 7 seems to have nothing wrong on line 7. Where should you look next?', 'The end of line 6', 'The first line of the file', 'The Python installation', 'The computer settings', 'An unclosed quote or bracket is often noticed only on the following line.']],
[['In what order does Python run a simple program?', 'From top to bottom, one line at a time.'], ['What type does input() always return?', 'Text, called a string.'], ['What breaks the grammar rules of a language?', 'A syntax error.']]],
[9, 'Store values and convert between the basic types.', `
A **variable** is a name that points to a value. You create one with a single equals sign.
| Type | Example | Used for |
| int | age = 21 | Whole numbers |
| float | gpa = 3.45 | Decimals |
| str | town = "Kumasi" | Text |
| bool | paid = True | Yes or no |
## Names
Use lowercase words joined by underscores, such as *total_fees*. A name cannot start with a digit or contain spaces.
## Arithmetic
\`+ - * /\` work as expected. Two more are very useful:
- **//** divides and drops the remainder: 17 // 5 is 3.
- **%** gives only the remainder: 17 % 5 is 2. If *n % 2* is 0, n is even.
## Converting
input() returns text, so *"20" + "5"* gives *"205"*. Convert first: *int("20") + int("5")* gives 25.
## Neat output
f-strings place values inside text: *print(f"{town} is {age} km away")*.
!warn Decimals are stored approximately: 0.1 + 0.2 is not exactly 0.3. For money, count in pesewas as whole numbers.
`, 'Variable: a name that refers to a value | Integer: a whole number | Float: a number with a decimal part | String: a piece of text', [
['What is the value of 17 % 5?', '2', '3', '3.4', '12', '5 goes into 17 three times, which leaves a remainder of 2.'],
['A program asks for two numbers and shows 34 for 3 and 4. What went wrong?', 'The inputs were joined as text', 'Python added them wrongly', 'The print function is broken', 'The numbers were too small', 'input() returns strings, and + joins strings. Convert with int() first.']],
[['What does // do?', 'Divides and drops the remainder.'], ['How do you test that n is even?', 'n % 2 == 0'], ['Why store money as whole pesewas?', 'Decimals are only approximate, so sums can drift.']]],
[9, 'Make a program choose between actions.', `
Programs become useful when they can decide. Python does it with **if**, **elif** and **else**.
## Comparing
| Symbol | Meaning |
| == | equal to |
| != | not equal to |
| < and > | less than, greater than |
| <= and >= | or equal to |
One equals sign stores a value. Two equals signs ask a question.
## A grading example
1. if score >= 80:
2. (indented) print("A")
3. elif score >= 70:
4. (indented) print("B")
5. elif score >= 60:
6. (indented) print("C")
7. else:
8. (indented) print("See your lecturer")
Python checks from the top and stops at the **first** true condition. Put the 60 test first and a score of 90 would print C.
## Indentation
The lines that belong to a condition are pushed in by four spaces. In Python this is grammar, not decoration.
## Combining
- **and**: both must be true. *age >= 18 and has_card*
- **or**: at least one is true.
- **not**: turns true into false.
!tip Test the edges. For a pass mark of 50, try 49, 50 and 51.
`, 'Condition: an expression that is true or false | Indentation: spaces at the start of a line that show which block it belongs to | Boolean: a value that is True or False', [
['A grading program tests score >= 60 before score >= 80. What happens to a score of 90?', 'It gets the grade for 60', 'It gets the grade for 80', 'It causes a syntax error', 'It gets both grades', 'Only the first true branch runs, so 90 is caught by the 60 test.'],
['Which line correctly asks whether x is 10?', 'if x == 10:', 'if x = 10:', 'if x => 10:', 'if (x) 10:', 'Comparison uses two equals signs, and the line ends with a colon.']],
[['Difference between = and ==?', '= stores a value. == compares two values.'], ['How many branches of an if/elif/else run?', 'Only one: the first that is true, or else.'], ['What three values test a pass mark of 50?', '49, 50 and 51.']]],
[9, 'Repeat work with for and while loops.', `
A loop runs the same lines many times.
## for: when you know what to go through
*for day in ["Mon", "Tue", "Wed"]:* runs once for each item. *for i in range(5):* gives 0, 1, 2, 3, 4. Notice that 5 is left out.
## while: when you wait for something
*while balance > 0:* keeps going as long as the condition is true. Something inside must change the condition.
## The running total
1. total = 0
2. for price in prices:
3. (indented) total = total + price
4. print(total)
Start the total **before** the loop. If you set it inside, it resets on every turn.
## Leaving early
- **break** ends the loop completely.
- **continue** skips to the next turn.
| Need | Use |
| Each item in a list | for |
| An exact number of times | for with range |
| Until the user types "quit" | while |
!warn If a program never stops, press Ctrl and C. Then check what was supposed to make the condition false.
`, 'Iteration: one turn of a loop | Infinite loop: a loop whose condition never becomes false | Accumulator: a variable that collects a running total', [
['Which numbers does range(1, 5) produce?', '1, 2, 3, 4', '1, 2, 3, 4, 5', '0, 1, 2, 3, 4', '2, 3, 4, 5', 'range starts at the first number and stops before the second.'],
['A total always equals the last price. What is the likely cause?', 'total = 0 is inside the loop', 'The list is empty', 'range is too short', 'break is missing', 'Resetting inside the loop throws away everything added before.']],
[['What does break do?', 'Ends the loop immediately.'], ['When is while better than for?', 'When you do not know how many turns are needed.'], ['Last number from range(10)?', '9']]],
[10, 'Package code into functions you can reuse.', `
A **function** is a named piece of work. You have used some already: print, input, int.
## Writing one
1. def fee_balance(total, paid):
2. (indented) return total - paid
*total* and *paid* are **parameters**. When you call *fee_balance(3000, 1200)*, the numbers are **arguments** and the call becomes 1800.
## Return is not print
- **return** hands a value back so the program can use it.
- **print** only shows something to a person.
A function with no return gives back *None*. This is one of the most common beginner bugs.
## Why bother?
- Write once, use many times.
- Fix a mistake in one place.
- A good name explains the code.
- Small pieces are easy to test.
## Scope
A variable created inside a function lives only there. Pass values in through parameters and get them out with return.
## Default values
*def greet(name, language="Twi"):* lets the caller leave out the second value.
!key One function, one job. If you need the word "and" to describe it, consider splitting it.
`, 'Parameter: a name in the function definition that receives a value | Argument: the actual value passed in a call | Return value: what a function hands back | Scope: where a variable can be seen', [
['A function prints its answer but has no return. What does x = f() store in x?', 'None', 'The printed answer', 'Zero', 'An error message', 'Without return, a function gives back None even if it printed something.'],
['Where can a variable made inside a function be used?', 'Only inside that function', 'Anywhere in the file', 'In any other function', 'Only in the main program', 'It is local to the function. Use return to hand its value out.']],
[['Parameter or argument: the value given in the call?', 'Argument.'], ['What does a function without return give back?', 'None.'], ['A quick test that a function does too much?', 'You need "and" to describe it.']]],
[10, 'Keep collections of data in lists and dictionaries.', `
## Lists: things in order
*marks = [67, 82, 45]*. Counting starts at **0**, so *marks[0]* is 67 and *marks[-1]* is the last item.
| Code | Result |
| marks.append(90) | Adds to the end |
| len(marks) | How many items |
| marks.sort() | Sorts the same list |
| marks[0:2] | The first two items |
## Dictionaries: things with labels
*student = {"name": "Ama", "level": 200}*. Look up by **key**: *student["name"]*. Asking for a key that is missing causes a KeyError. *student.get("phone", "none")* is safer.
## Which one?
- A queue of patients in order: list.
- A phone book: dictionary.
- A class of students: a **list of dictionaries**. This shape is everywhere in real software.
## Going through both
- for m in marks:
- for key, value in student.items():
!warn *b = marks* does not copy the list. Both names point to the same one, so changing b changes marks. Use *marks.copy()*.
`, 'Index: the position of an item, starting at 0 | Key: the label used to find a value in a dictionary | Slice: part of a list, such as marks[0:2]', [
['For marks = [67, 82, 45], what is marks[1]?', '82', '67', '45', 'An error', 'Positions start at 0, so position 1 is the second item.'],
['Which structure suits looking up a price by product name?', 'Dictionary', 'List', 'Float', 'Loop', 'A dictionary finds a value directly from its key.']],
[['Index of the first item in a list?', '0'], ['Safe way to read a key that may be missing?', 'd.get(key, default)'], ['Does b = a copy a list?', 'No. Both names point to the same list. Use a.copy().']]],
[9, 'Save data to files and read it back.', `
Variables vanish when a program ends. Files keep data.
## The safe pattern
1. with open("notes.txt", "w", encoding="utf-8") as f:
2. (indented) f.write("First note\\n")
**with** closes the file for you, even if something goes wrong.
| Mode | Meaning |
| "r" | Read. The file must exist |
| "w" | Write. **Erases** what was there |
| "a" | Append. Adds to the end |
## Reading
*for line in f:* reads one line at a time, which works even for huge files. Use *line.strip()* to remove the newline at the end.
## CSV files
Spreadsheets can be saved as CSV. Python's *csv* module reads each row, and *csv.DictReader* gives each row as a dictionary using the header names.
## When the file is missing
1. try: open and read the file
2. except FileNotFoundError: print("No saved notes yet")
!warn Opening an important file with "w" by mistake empties it at once. Keep a backup and test with a copy.
`, 'Append: add to the end of a file | CSV: a text file where commas separate columns | Exception: an error that a program can catch and handle', [
['You want to add today\'s entry without losing old ones. Which mode?', '"a"', '"w"', '"r"', '"x"', 'Append adds to the end. "w" would erase the earlier entries.'],
['What is the main benefit of "with open(...)"?', 'The file is always closed properly', 'The file opens faster', 'The file is encrypted', 'The file is backed up', 'with closes the file when the block ends, even after an error.']],
[['Which mode erases a file?', '"w"'], ['What removes the newline from a line?', 'line.strip()'], ['How do you catch a missing file?', 'try / except FileNotFoundError']]],
[9, 'Find and fix faults with a calm method.', `
Everyone writes bugs. Skilled programmers simply have a method for finding them.
## Three kinds
| Kind | Sign | Example |
| Syntax error | Will not start | Missing colon |
| Runtime error | Stops part-way | Dividing by zero |
| Logic error | Runs, wrong answer | Using < instead of <= |
Logic errors are the hardest because Python does not complain.
## Read the traceback from the bottom
The last line names the error. The lines above show where it happened.
- **NameError**: the name is misspelt or not created yet.
- **TypeError**: mixing types, such as text plus a number.
- **IndexError**: a position past the end of a list.
## A method
1. Make it fail on purpose, with the smallest input you can.
2. Say what you expected and what you got.
3. Print the variables just before the fault.
4. Change **one** thing. Run again.
5. When fixed, test the edges as well.
## Explain it aloud
Describe the code line by line to a friend, or to a rubber duck. You will often hear the mistake yourself.
!key Change one thing at a time. If you change five and it works, you have learned nothing about why.
`, 'Traceback: the report Python prints when a program crashes | Logic error: code that runs but gives the wrong result | Breakpoint: a place where a debugger pauses the program', [
['A program runs but charges one day too few. What kind of error is this?', 'Logic error', 'Syntax error', 'Runtime error', 'Installation error', 'It runs without complaint, and only the answer is wrong.'],
['Which part of a traceback should you read first?', 'The last line', 'The first line', 'The middle line', 'The file name only', 'The last line names the error. Then work upwards to find where.']],
[['Which error is hardest to notice?', 'A logic error, because Python does not complain.'], ['What does a TypeError suggest?', 'Values of the wrong type were mixed, such as text and a number.'], ['How many things should you change at once?', 'One.']]]
] };
