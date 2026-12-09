### Scenario

A field operations team tracks fiber repair and install work orders in a paid third-party SaaS tool that is
being replaced because its contract is ending. The new tool has three roles: dispatcher (sees all orders),
technician (sees their own), and admin (manages users).

### Timed build (75 minutes)

Build a working internal replacement for the tool described in the scenario. It does not need to be pretty.
It needs to work, and it needs to handle the data it will actually be given. The README described below
takes the place of the per-part AI note.

### What the app must do

●  Load work orders from the CSV below and show them in a list.
●  Create and edit a work order through a form, with validation.
●  Enforce this status flow: New, Scheduled, In Progress, Completed. A work order can also be
Cancelled from any status. A work order cannot be marked Completed unless a technician is
assigned.

●  Search the list, filter by status, town and priority, and sort by due date. Flag work orders that are

past due and not Completed or Cancelled.

●  Keep an audit log. Every edit and status change records what changed, the old and new values,

and when. Show the log for each work order.

●  Show a summary: count by status, count past due, and average days open for Completed work

orders.

●  Export the current filtered list to CSV.

Optional, if time allows

●  Two views: dispatcher (all work orders) and technician (only their own).
●  Import a new CSV and report which rows were rejected and why.

### Sample data

Copy the rows below into a file. The data is not clean, and your app will be judged on how it handles
that.

id,customer,town,issue,priority,status,assigned_to,created,due
WO-1001,J. Alvarez,Buhler,Fiber cut at pedestal,High,In Progress,T.
Nguyen,2026-11-02,2026-11-04
WO-1002,Maple Dental,Hutchinson,Intermittent drops,medium,new,,2026-11-03,2026-11-10
WO-1003,R. Becker,Newton,ONT replacement,Low,Scheduled,T.
Nguyen,2026-11-05,2026-11-12
WO-1004,Carson Farms,Inman,No signal after storm,High,Completed,D.
Ortiz,2026-10-28,2026-10-30
WO-1005,Riverside Cafe,Hutchinson,Router swap,,Scheduled,D.
Ortiz,2026-11-06,2026-11-09
WO-1006,P. Lindqvist,Buhler,Slow speeds,Medium,In progress,T.
Nguyen,2026-11-07,11/08/2026
WO-1002,Maple Dental,Hutchinson,Intermittent drops,Medium,New,,2026-11-03,2026-11-10
WO-1008,S. Okafor,McPherson,Conduit damage,High,Completed,,2026-11-01,2026-11-03
WO-1009,Hilltop Church,Newton,New install,Low,Cancelled,,2026-11-08,2026-11-20
WO-1010,A. Brandt,Inman,Static on phone line,Medium,Scheduled,D.
Ortiz,2026-11-12,2026-11-05
