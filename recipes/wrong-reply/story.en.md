# Two Sams
lang: en
start: 2026-05-06 19:00
about: Two messages. One name.
## messages
### Accountant
with: Sam
Sam: Send the receipts.
### Partner
with: Sam
Sam: My place tonight?
## when start
in Accountant
Sam: Still waiting.
> I’ll bring champagne
  Sam: Keep the receipt for that too.
  in Partner
  Sam: Why is our accountant coming?
  > (Turn the phone over)
    ending Deduction
## ending Deduction
hint: Two Sams
The three of us finished our taxes.
