<html>
<head><style>
.tab {
    margin-left: 30px;
}
</style></head>
<body>
<p>Dear Registry Administrator,</p>
<p>During its regular update, the UK ETS Registry found future bank holidays in its records
    that are no longer in the official GOV.UK list. </p>
<p>
<ul>
    <li>Run date and time: ${runDateTime} (UK time)</li>
    <li>Source: ${sourceUrl}</li>
</ul>
</p>
<p><b>Bank holidays to review</b></p>
<p>
<ul>
<#list holidays as holiday>
    <li>${holiday}</li>
</#list>
</ul>
</p>

<p>No changes have been made to these dates. The Registry still treats them as bank holidays.
    You will receive this email only once for each date.</p>
<p><b>What you need to do</b></p>
<p>Please forward this email to the Registry development team, or raise a ticket on the UK ETS Registry Service Desk.
    The development team will check these dates against <a href="https://www.gov.uk/bank-holidays">GOV UK Bank Holidays</a>
    and, if needed, remove them from the Registry by hand.</p>

<p>This is an automated email from the UK ETS Registry. Please do not reply.</p>
</body>
</html>