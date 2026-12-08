Dear Registry Administrator,

The UK ETS Registry has added new UK bank holidays from the official GOV.UK list.

- Run date and time: ${runDateTime} (UK time)
- Source: ${sourceUrl}

New bank holidays (${addedCount})

<#list holidays as holiday>
  -${holiday.getDate()} | ${holiday.getTitle()}
</#list>

The Registry now holds UK bank holidays up to ${latestHolidayDate}.

These dates affect how the Registry calculates working days, for example transaction and Trusted Account List delays.
You do not need to do anything, unless a date above looks wrong.If it does, please contact the Registry development team.

This is an automated email from the UK ETS Registry. Please do not reply.