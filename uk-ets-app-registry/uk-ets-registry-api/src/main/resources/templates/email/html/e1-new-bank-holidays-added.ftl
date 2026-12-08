<html>
<head><style>
.tab {
    margin-left: 30px;
}
</style></head>
<body>
<p>Dear Registry Administrator,</p>
<p>The UK ETS Registry has added new UK bank holidays from the official GOV.UK list. </p>
<p>
<ul>
    <li>Run date and time: ${runDateTime} (UK time)</li>
    <li>Source: ${sourceUrl}</li>
</ul>
</p>
<p><b>New bank holidays (${addedCount})</b></p>
<p>
<ul>
<#list holidays as holiday>
    <li>${holiday.getDate()} | ${holiday.getTitle()}</li>
</#list>
</ul>
</p>

<p>The Registry now holds UK bank holidays up to ${latestHolidayDate}.</p>
<p>These dates affect how the Registry calculates working days,
    for example transaction and Trusted Account List delays.
    You do not need to do anything, unless a date above looks wrong.
    If it does, please contact the Registry development team.</p>

<p>This is an automated email from the UK ETS Registry. Please do not reply.</p>
</body>
</html>