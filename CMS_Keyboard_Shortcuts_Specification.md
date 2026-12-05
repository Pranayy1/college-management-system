# CMS Keyboard Shortcuts Specification

**Project:** College Management System (CMS)\
**Target:** Web application only (initial release)\
**Audience:** Admin and Faculty accounts\
**Status:** Proposed shortcut specification --- not yet implemented\
**Last updated:** 5 December 2026

------------------------------------------------------------------------

## 1. Purpose and scope

This document defines the keyboard shortcuts planned for the CMS web
application. The goal is to make repetitive academic and administrative
data-entry tasks---especially attendance and marks entry---possible with
the keyboard, with an Excel-like workflow.

### In scope

-   Attendance entry
-   Marks entry
-   Student and faculty forms
-   Fee management and payment verification
-   Table/grid navigation
-   Import and export workflows
-   A dedicated **Shortcut Help** panel

### Platform and role availability

  -----------------------------------------------------------------------
  Area                                Availability
  ----------------------------------- -----------------------------------
  Web application                     Included

  Electron desktop application        Not included in the first
                                      implementation; the design should
                                      remain reusable

  Android application                 Excluded

  Admin account                       Shortcut Help panel visible;
                                      shortcuts enabled according to
                                      permissions

  Faculty account                     Shortcut Help panel visible;
                                      shortcuts enabled according to
                                      permissions

  Student account                     Shortcut Help panel hidden;
                                      admin/faculty data-entry shortcuts
                                      unavailable

  Mobile-sized screens                Shortcut Help panel hidden
  -----------------------------------------------------------------------

The panel must be hidden on mobile-sized screens. This is a visibility
rule for the help panel, not a claim that every keyboard shortcut is
useful on touch devices.

------------------------------------------------------------------------

## 2. Shortcut behaviour and safety rules

1.  Shortcuts must respect the signed-in user's existing role and
    permissions. Hiding a shortcut or panel is not a substitute for
    backend authorization.
2.  Grid navigation keys are active only while a supported data-entry
    grid has keyboard focus or Data-entry Mode is active.
3.  Single-letter shortcuts such as `P`, `A`, `L`, `O`, `V`, and `R`
    must not trigger while the user is typing in a text field, textarea,
    search box, content-editable area, or another normal form control.
4.  `Enter` in a grid moves to the next student in the same column.
    `Shift + Enter` moves to the previous student. In a normal form,
    Enter keeps its normal form behaviour unless a specific form action
    is documented.
5.  `Tab` and `Shift + Tab` follow the normal accessible focus order. In
    a grid, they may move between editable cells.
6.  `Esc` cancels the current cell edit or closes the active
    dialog/panel. It must not discard an entire unsaved form without
    warning.
7.  `Ctrl + S` saves only when a supported CMS data-entry form/grid is
    active. It must not interfere with browser save behaviour elsewhere.
8.  Browser/system shortcuts such as `Alt + Left`, `Alt + Right`,
    `Ctrl + F`, `Ctrl + A`, `Ctrl + C`, and `Ctrl + V` should not be
    globally overridden.
9.  Every save must show a clear success or failure result. A failed
    save must not be presented as successful.
10. Bulk actions such as fill-down, paste, approve, reject, and delete
    must validate data and follow existing confirmation and permission
    rules.

------------------------------------------------------------------------

## 3. Global and grid shortcuts

These are shared by supported data-entry pages.

  -----------------------------------------------------------------------
  Shortcut                Action                  Notes
  ----------------------- ----------------------- -----------------------
  `F1`                    Open Shortcut Help      Only on supported
                                                  desktop web screens; do
                                                  not override
                                                  browser/system
                                                  behaviour if it cannot
                                                  be safely intercepted

  `F2`                    Toggle Data-entry Mode  Activates
                                                  keyboard-first
                                                  interaction in a
                                                  supported grid

  `Esc`                   Cancel current edit /   Unsaved form data must
                          close active dialog     be protected

  `Ctrl + S`              Save current data-entry Only when a supported
                          form/grid               CMS editor is active

  `↑`                     Move one row up         Grid focus only

  `↓`                     Move one row down       Grid focus only

  `←`                     Move one editable       Grid focus only
                          column left             

  `→`                     Move one editable       Grid focus only
                          column right            

  `Enter`                 Commit current cell and Grid focus only
                          move to the next row in 
                          the same column         

  `Shift + Enter`         Commit current cell and Grid focus only
                          move to the previous    
                          row in the same column  

  `Tab`                   Move to the next        Preserve accessible
                          editable cell/control   focus order

  `Shift + Tab`           Move to the previous    Preserve accessible
                          editable cell/control   focus order

  `Home`                  Move to the first       Grid focus only
                          editable cell in the    
                          current row             

  `End`                   Move to the last        Grid focus only
                          editable cell in the    
                          current row             

  `Ctrl + Home`           Move to the first cell  Grid focus only; do not
                          in the grid             intercept outside the
                                                  grid

  `Ctrl + End`            Move to the last cell   Grid focus only; do not
                          in the grid             intercept outside the
                                                  grid

  `Page Up`               Move up by one visible  Grid focus only
                          grid page               

  `Page Down`             Move down by one        Grid focus only
                          visible grid page       

  `Delete`                Clear the selected      Confirm or support undo
                          editable cell/value     where appropriate

  `Ctrl + D`              Fill the selected value Only in supported
                          down into the selected  grids; validate every
                          range                   target cell

  `Ctrl + Enter`          Submit the active form  Only where the form
                                                  explicitly supports
                                                  this action
  -----------------------------------------------------------------------

**Navigation convention:** `Enter` moves vertically to the next student
while keeping the same column. `Tab` moves horizontally to the next
editable cell. This convention should be consistent across attendance
and marks grids.

------------------------------------------------------------------------

## 4. Attendance shortcuts

Available to Admin and Faculty users who have permission to manage
attendance.

  -----------------------------------------------------------------------
  Shortcut                Action                  Notes
  ----------------------- ----------------------- -----------------------
  `A`                     Mark selected student   Only when an attendance
                          Absent                  cell/grid is active

  `H`                     Mark selected student   Only if Holiday is a
                          Holiday                 supported attendance
                                                  status for that context

  `L`                     Mark selected student   Only if Late is
                          Late                    supported by the CMS
                                                  attendance model

  `O`                     Mark selected student   Only if On Duty is
                          On Duty                 supported by the CMS
                                                  attendance model

  `P`                     Mark selected student   Only when an attendance
                          Present                 cell/grid is active

  `Space`                 Toggle Present / Absent Only if the current
                                                  status is one of those
                                                  two states

  `Enter`                 Apply current value and Same column
                          move to the next        
                          student                 

  `Shift + Enter`         Apply current value and Same column
                          move to the previous    
                          student                 

  `Ctrl + D`              Fill selected           Selected range only;
                          attendance status down  validate before
                                                  applying

  `Ctrl + S`              Save attendance         Use existing attendance
                                                  save/API workflow
  -----------------------------------------------------------------------

**Status note:** `P` and `A` are the core proposed statuses. `L`, `O`,
and `H` must be enabled only if those statuses already exist or are
formally added to the CMS attendance rules. Do not silently create new
database statuses just to support a shortcut.

------------------------------------------------------------------------

## 5. Marks-entry shortcuts

Available to Admin and Faculty users who have permission to enter or
edit marks.

  -----------------------------------------------------------------------
  Shortcut                Action                  Notes
  ----------------------- ----------------------- -----------------------
  `0–9`                   Enter numeric marks     Input goes into the
                                                  selected marks cell

  `Backspace`             Delete the previous     Normal text-editing
                          digit while editing a   behaviour
                          cell                    

  `Delete`                Clear the selected      Must distinguish blank
                          marks cell              from zero

  `Enter`                 Commit marks and move   Validate against
                          to the next student in  maximum marks
                          the same column         

  `Shift + Enter`         Move to the previous    Validate current cell
                          student in the same     before leaving
                          column                  

  `Tab`                   Move to the next marks  For example, Internal →
                          column                  Mid-term → Practical

  `Shift + Tab`           Move to the previous    
                          marks column            

  `↑ / ↓`                 Move between students   

  `← / →`                 Move between editable   
                          assessment columns      

  `Ctrl + D`              Fill selected marks     Validate each student's
                          value down              assessment limits

  `Ctrl + S`              Save marks              Use existing marks
                                                  save/API workflow

  `Esc`                   Cancel the current cell Do not discard other
                          edit                    unsaved cells
  -----------------------------------------------------------------------

**Validation requirements:**

-   Marks must not exceed the maximum marks configured for the
    assessment.
-   Negative marks must be rejected unless the assessment rules
    explicitly permit them.
-   A blank mark must remain distinct from `0`.
-   Invalid cells must be identified clearly and must not be silently
    saved.

------------------------------------------------------------------------

## 6. Student management shortcuts

Available according to the user's existing student-management
permissions. These actions apply to the web application.

  -----------------------------------------------------------------------
  Shortcut                Action                  Notes
  ----------------------- ----------------------- -----------------------
  `Alt + N`               Add a new student       Opens the student form

  `Alt + E`               Edit the selected       Only when a student
                          student                 record is selected and
                                                  no conflicting editor
                                                  is active

  `Alt + D`               Delete the selected     Requires confirmation
                          student                 and permission

  `Tab`                   Move to the next form   Standard form
                          field                   navigation

  `Shift + Tab`           Move to the previous    Standard form
                          form field              navigation

  `Ctrl + Enter`          Submit the student form Validate required
                                                  fields first

  `Ctrl + S`              Save the student form   Only while the form is
                                                  active

  `Esc`                   Cancel current edit /   Warn before discarding
                          close form              unsaved changes
  -----------------------------------------------------------------------

Suggested field order should follow the actual CMS form, not a
hard-coded assumption. The form should retain its existing validation
and required-field rules.

------------------------------------------------------------------------

## 7. Faculty management shortcuts

Available only to Admin users or other roles already authorized to
manage faculty records.

  -----------------------------------------------------------------------
  Shortcut                Action                  Notes
  ----------------------- ----------------------- -----------------------
  `Alt + N`               Add a new faculty       Opens the faculty form
                          record                  

  `Alt + E`               Edit the selected       Requires a selected
                          faculty record          record

  `Alt + D`               Delete the selected     Requires confirmation
                          faculty record          and permission

  `Tab`                   Move to the next form   
                          field                   

  `Shift + Tab`           Move to the previous    
                          form field              

  `Ctrl + Enter`          Submit the faculty form Validate required
                                                  fields

  `Ctrl + S`              Save the faculty form   Only while the form is
                                                  active

  `Esc`                   Cancel current edit /   Protect unsaved changes
                          close form              
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 8. Fee management and payment verification shortcuts

Available only to users authorized for the corresponding fee/payment
operations.

  -----------------------------------------------------------------------
  Shortcut                Action                  Notes
  ----------------------- ----------------------- -----------------------
  `Alt + F`               Open Fee Management     Only where the user has
                                                  access

  `Alt + P`               Open Payment            Only where the user has
                          Verification            access

  `Enter`                 Open the selected       List/grid focus only
                          fee/payment record      

  `V`                     Approve the selected    Requires verification
                          payment                 checks and confirmation

  `R`                     Reject the selected     Require a rejection
                          payment                 reason and confirmation

  `Ctrl + S`              Save the active         Does not replace
                          fee/payment form        payment verification

  `Esc`                   Close the active dialog Protect unsaved data
                          / cancel current edit   
  -----------------------------------------------------------------------

**Safety note:** Approval and rejection must use the existing
payment-verification backend workflow. A keyboard shortcut must never
bypass UTR checks, duplicate checks, role checks, audit records, or
confirmation requirements.

------------------------------------------------------------------------

## 9. Import and export shortcuts

Available to Admin and any other role already authorized for the
relevant operation.

  -----------------------------------------------------------------------
  Shortcut                Action                  Notes
  ----------------------- ----------------------- -----------------------
  `Alt + I`               Open Import Data        Opens the import
                                                  workflow

  `Alt + X`               Open Export Data        Opens the export
                                                  workflow

  `Ctrl + A`              Select all rows/cells   Do not override text
                          in the active grid      selection in an input

  `Ctrl + C`              Copy selected grid      Preserve tab/newline
                          cells                   format for spreadsheet
                                                  compatibility

  `Ctrl + V`              Paste tabular data into Validate all pasted
                          the active grid         values before saving

  `Delete`                Clear selected editable Do not delete database
                          cells                   records

  `Ctrl + D`              Fill selected value     Only for supported grid
                          down                    ranges

  `Esc`                   Cancel import/export    Do not interrupt an
                          dialog or current       already committed
                          operation               operation
  -----------------------------------------------------------------------

Clipboard support should be limited to supported data grids. Pasted
spreadsheet data must be validated and previewed before it is committed
to the database.

------------------------------------------------------------------------

## 10. Shortcut Help panel specification

A separate **Shortcut Help** panel will be available to Admin and
Faculty accounts on the web application.

### Visibility

-   Show the panel entry point only to Admin and Faculty roles.
-   Hide the panel entry point on mobile-sized screens.
-   Do not show it to Student accounts.
-   The panel must not grant permissions; it only documents shortcuts
    the current user is authorized to use.
-   The panel should be available from a clearly labelled **Shortcut
    Help** control in the desktop web interface.

### Panel contents and layout

1.  Panel title: **Keyboard Shortcuts**
2.  A minimal search input with placeholder: `Search shortcuts...`
3.  A list of shortcuts sorted alphabetically by their **action name**
    (A--Z), not by key combination.
4.  Each result should show:
    -   Action name
    -   Shortcut key combination
    -   Module/category
    -   Short contextual note where necessary
5.  Search should match action names, shortcut keys, and module names.
6.  Search results should update as the user types.
7.  Show a concise "No shortcuts found" message when there are no
    matches.
8.  The panel must be keyboard accessible. Users should be able to focus
    the search field, move through results, and close the panel without
    a mouse.
9.  The list should reflect the shortcuts available to the signed-in
    role and current page/context. Unavailable actions should not be
    presented as usable.

### Alphabetical ordering example

The final panel should sort by action label, for example:

-   Add new faculty record --- `Alt + N`
-   Add new student --- `Alt + N`
-   Approve selected payment --- `V`
-   Cancel current edit --- `Esc`
-   Copy selected grid cells --- `Ctrl + C`
-   Delete selected faculty record --- `Alt + D`
-   Delete selected student --- `Alt + D`
-   Enter Data-entry Mode --- `F2`
-   Export Data --- `Alt + X`
-   Fill selected value down --- `Ctrl + D`
-   Import Data --- `Alt + I`
-   Mark selected student Absent --- `A`
-   Mark selected student Present --- `P`
-   Open Fee Management --- `Alt + F`
-   Open Payment Verification --- `Alt + P`
-   Save current data-entry form/grid --- `Ctrl + S`

The complete panel list must be generated from the finalized shortcut
registry so its contents do not drift from the actual implementation.

------------------------------------------------------------------------

## 11. Proposed implementation order

  -----------------------------------------------------------------------
  Phase                   Work                    Priority
  ----------------------- ----------------------- -----------------------
  1                       Finalize shortcut       Required first
                          registry and            
                          role/context rules      

  2                       Build Shortcut Help     High
                          panel with A--Z sorting 
                          and search              

  3                       Build shared grid       High
                          navigation and          
                          Data-entry Mode         

  4                       Add attendance          High
                          shortcuts               

  5                       Add marks-entry         High
                          shortcuts               

  6                       Add student and faculty Medium
                          form shortcuts          

  7                       Add fee and             Medium
                          payment-verification    
                          shortcuts               

  8                       Add import/export and   Later
                          clipboard grid support  

  9                       Test browser conflicts, Required
                          permissions,            
                          accessibility,          
                          validation and save     
                          failures                
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 12. Decisions to confirm before implementation

This document is a proposed specification, not a record of implemented
functionality. Before coding, confirm:

-   Whether the attendance model supports Late, On Duty, and Holiday
    statuses. Until confirmed, only Present and Absent should be treated
    as guaranteed shortcuts.
-   Whether the marks pages use a grid with multiple assessment columns
    or separate forms.
-   Which exact roles can create, edit, or delete student/faculty
    records in the current authorization model.
-   Whether the current fee/payment screens support the proposed
    keyboard actions.
-   The desktop/mobile breakpoint used by the existing CMS responsive
    layout.
-   Whether `F1` and `F2` can be intercepted safely in the supported
    browsers. If not, provide the same actions through visible buttons
    without overriding browser behaviour.

**Implementation principle:** Keep shortcut definitions in one reusable
registry and use that same registry both to handle keyboard events and
to populate the Shortcut Help panel. This keeps the help panel accurate
and makes later maintenance easier.
