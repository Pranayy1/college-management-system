# CMS Keyboard Shortcuts Specification

**Project:** College Management System (CMS)\
**Target:** Web application only (initial release)\
**Audience:** Admin and Faculty accounts\
**Status:** Proposed specification --- not yet implemented\
**Last updated:** 5 December 2026

------------------------------------------------------------------------

## 1. Purpose and scope

This document defines the keyboard shortcuts planned for the CMS web
application. The goal is to make repetitive academic and administrative
data-entry tasks---especially attendance and marks entry---possible with
the keyboard, with an Excel-like workflow.

### In scope

-   Attendance entry, including Present, Absent, Late, On Duty and
    Holiday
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
                                      implementation; design should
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

------------------------------------------------------------------------

## 2. Shared behaviour and safety rules

1.  Shortcuts must respect the signed-in user's existing role and
    permissions. Hiding a shortcut or panel is not a substitute for
    backend authorization.
2.  Grid navigation keys are active only while a supported data-entry
    grid has keyboard focus or Data-entry Mode is active.
3.  Single-letter shortcuts must not trigger while the user is typing in
    a text field, textarea, search box, content-editable area, or
    another normal form control.
4.  `Enter` in a grid commits the current cell and moves to the next
    student in the same column. `Shift + Enter` moves to the previous
    student.
5.  `Tab` and `Shift + Tab` follow the normal accessible focus order. In
    a grid, they may move between editable cells.
6.  `Esc` cancels the current cell edit or closes the active
    dialog/panel. It must not discard an entire unsaved form without
    warning.
7.  `Ctrl + S` saves only when a supported CMS data-entry form/grid is
    active. It must not interfere with browser save behaviour elsewhere.
8.  Browser/system shortcuts such as `Alt + Left`, `Alt + Right`,
    `Ctrl + F`, `Ctrl + A`, `Ctrl + C`, and `Ctrl + V` should not be
    globally overridden. Clipboard shortcuts may be handled only while a
    supported grid has focus.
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
                                                  behaviour if unsafe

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

  `Ctrl + Home`           Move to the first cell  Grid focus only
                          in the grid             

  `Ctrl + End`            Move to the last cell   Grid focus only
                          in the grid             

  `Page Up`               Move up by one visible  Grid focus only
                          grid page               

  `Page Down`             Move down by one        Grid focus only
                          visible grid page       

  `Delete`                Clear the selected      Must distinguish
                          editable cell/value     clearing from deleting
                                                  a database record

  `Ctrl + D`              Fill the selected value Supported grids only;
                          down into the selected  validate every target
                          range                   cell

  `Ctrl + Enter`          Submit the active form  Only where explicitly
                                                  supported
  -----------------------------------------------------------------------

**Navigation convention:** `Enter` moves vertically to the next student
while keeping the same column. `Tab` moves horizontally to the next
editable cell. This convention should be consistent across attendance
and marks grids.

------------------------------------------------------------------------

## 4. Attendance shortcuts and status indicators

Available to Admin and Faculty users who have permission to manage
attendance.

### Attendance status shortcuts

  -----------------------------------------------------------------------
  Shortcut                Status                  Meaning
  ----------------------- ----------------------- -----------------------
  `P`                     Present                 Student attended

  `A`                     Absent                  Student did not attend

  `L`                     Late                    Student arrived late

  `O`                     On Duty                 Student is recorded as
                                                  on duty

  `H`                     Holiday                 The day/session is
                                                  marked as a holiday,
                                                  subject to attendance
                                                  rules
  -----------------------------------------------------------------------

### Attendance navigation and actions

  -----------------------------------------------------------------------
  Shortcut                Action                  Notes
  ----------------------- ----------------------- -----------------------
  `P`                     Mark selected student   Attendance grid must be
                          Present                 active

  `A`                     Mark selected student   Attendance grid must be
                          Absent                  active

  `L`                     Mark selected student   Attendance grid must be
                          Late                    active

  `O`                     Mark selected student   Attendance grid must be
                          On Duty                 active

  `H`                     Mark selected student   Attendance grid must be
                          Holiday                 active; apply according
                                                  to the selected
                                                  date/session rules

  `Space`                 Toggle Present / Absent Only when current
                                                  status is Present or
                                                  Absent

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

### Attendance page status capsule

The Attendance page must display a compact, clearly visible **keyboard
status legend/capsule** near the attendance grid. It should explain the
one-letter status keys, for example:

`P = Present` · `A = Absent` · `L = Late` · `O = On Duty` ·
`H = Holiday`

Requirements:

-   The capsule is visible on the Attendance page for users who can
    manage attendance.
-   It should be compact and visually distinct without taking
    significant space from the student list.
-   It must show only statuses supported in the current attendance
    context.
-   It should make clear that the letters are keyboard shortcuts and
    work when the attendance grid is active.
-   It must not imply that pressing `H` changes the entire date to a
    holiday if the intended operation is only a selected-cell action.
    The exact holiday scope must follow the finalized attendance data
    model.
-   The capsule is an explanatory legend; it does not replace the
    separate Shortcut Help panel.

### Attendance data model and business rules

Late, On Duty and Holiday are new requirements and are not part of the
current CMS attendance functionality. They must be added deliberately
rather than treated as frontend-only labels.

Before implementation, define:

-   The canonical stored values for all attendance statuses.
-   Whether Holiday is a per-student status or a date/session-level
    condition. A holiday usually applies to the whole
    class/date/session, so the data model should avoid recording
    contradictory individual attendance on a holiday.
-   Whether On Duty and Late count as present for attendance percentage
    calculations.
-   How existing attendance reports, summaries, filters, exports and
    imports display these new statuses.
-   How old attendance records remain compatible after the schema
    change.

The same status definitions must be used by the UI, API validation,
database constraints, reports and import/export logic.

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

### Marks validation

-   Marks must not exceed the maximum marks configured for the
    assessment.
-   Negative marks must be rejected unless assessment rules explicitly
    permit them.
-   A blank mark must remain distinct from `0`.
-   Invalid cells must be identified clearly and must not be silently
    saved.

------------------------------------------------------------------------

## 6. Student management shortcuts

Available according to existing student-management permissions.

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

The field order must follow the actual CMS form and preserve its
existing validation rules.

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

Approval and rejection must use the existing backend workflow. Shortcuts
must never bypass UTR checks, duplicate checks, role checks, audit
records or confirmation requirements.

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

Clipboard support is limited to supported data grids. Pasted spreadsheet
data must be validated and previewed before database commit.

------------------------------------------------------------------------

## 10. Shortcut Help panel specification

A separate **Shortcut Help** panel will be available to Admin and
Faculty accounts on the web application.

### Visibility

-   Show the panel entry point only to Admin and Faculty roles.
-   Hide the panel entry point on mobile-sized screens.
-   Do not show it to Student accounts.
-   The panel documents shortcuts; it does not grant permissions.
-   Place a clearly labelled **Shortcut Help** control in the desktop
    web interface.

### Panel contents and layout

1.  Panel title: **Keyboard Shortcuts**
2.  Minimal search input with placeholder: `Search shortcuts...`
3.  List shortcuts sorted alphabetically by their **action name**
    (A--Z), not by key combination.
4.  Each result shows:
    -   Action name
    -   Shortcut key combination
    -   Module/category
    -   Short contextual note where necessary
5.  Search matches action names, shortcut keys and module names.
6.  Search results update as the user types.
7.  Show `No shortcuts found` when there are no matches.
8.  The panel is keyboard accessible: users can focus search, navigate
    results and close the panel without a mouse.
9.  The list reflects shortcuts available to the signed-in role and
    current page/context. Unavailable actions must not be presented as
    usable.
10. The panel's A--Z ordering must be generated from the same shortcut
    registry used by the keyboard event handler.

### Alphabetical ordering example

-   Add a new faculty record --- `Alt + N`
-   Add a new student --- `Alt + N`
-   Approve the selected payment --- `V`
-   Cancel the current edit --- `Esc`
-   Copy selected grid cells --- `Ctrl + C`
-   Enter Data-entry Mode --- `F2`
-   Fill selected value down --- `Ctrl + D`
-   Import Data --- `Alt + I`
-   Mark selected student Absent --- `A`
-   Mark selected student Holiday --- `H`
-   Mark selected student Late --- `L`
-   Mark selected student On Duty --- `O`
-   Mark selected student Present --- `P`
-   Open Fee Management --- `Alt + F`
-   Open Payment Verification --- `Alt + P`
-   Save current data-entry form/grid --- `Ctrl + S`

------------------------------------------------------------------------

## 11. Proposed implementation order

  -----------------------------------------------------------------------
  Phase                   Work                    Priority
  ----------------------- ----------------------- -----------------------
  1                       Finalize shortcut       Required first
                          registry, role/context  
                          rules and attendance    
                          status semantics        

  2                       Add database/API        High
                          support for Late, On    
                          Duty and Holiday,       
                          including reporting and 
                          import/export           
                          compatibility           

  3                       Build Shortcut Help     High
                          panel with A--Z         
                          sorting, search and     
                          responsive visibility   

  4                       Build shared grid       High
                          navigation and          
                          Data-entry Mode         

  5                       Add attendance          High
                          shortcuts and status    
                          capsule                 

  6                       Add marks-entry         High
                          shortcuts               

  7                       Add student and faculty Medium
                          form shortcuts          

  8                       Add fee and             Medium
                          payment-verification    
                          shortcuts               

  9                       Add import/export and   Later
                          clipboard grid support  

  10                      Test browser conflicts, Required
                          permissions,            
                          accessibility,          
                          validation and save     
                          failures                
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 12. Decisions to confirm before implementation

The following are implementation details to verify against the current
codebase:

-   Confirm the exact attendance schema and decide whether Holiday is a
    date/session-level state or a per-student attendance status.
-   Decide whether Late and On Duty count as present in attendance
    percentage calculations.
-   Confirm the marks page grid structure and assessment columns.
-   Confirm exact role permissions for student/faculty management and
    fee operations.
-   Confirm the desktop/mobile breakpoint used by the CMS responsive
    layout.
-   Verify whether `F1` and `F2` can be intercepted safely in supported
    browsers. If not, provide visible controls without overriding
    browser behaviour.

**Implementation principle:** Keep shortcut definitions in one reusable
registry and use that same registry both to handle keyboard events and
populate the Shortcut Help panel. Keep attendance status definitions
consistent across UI, API, database, reports and import/export.
