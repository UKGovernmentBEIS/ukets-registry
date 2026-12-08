<html>
<head><style>
.tab {
    margin-left: 30px;
}
</style></head>
<body>
<p>Dear Registry Administrator,</p>
<p>The UK ETS Registry could not update its UK bank holidays from the official GOV.UK list. </p>
<p>
<ul>
    <li>Run date and time: ${runDateTime} (UK time)</li>
    <li>Source: ${sourceUrl}</li>
</ul>
</p>
<p><b>Error Details</b></p>
<p>${errorMessage}</p>

<p>No changes have been made.
    <#if latestHolidayDate??>
        The Registry still uses its current list of bank holidays, which runs up to ${latestHolidayDate}.
    <#else>
        The Registry currently has no bank holidays recorded.
    </#if>
</p>
<p><b>What you need to do</b></p>
<p>Please forward this email to the Registry development team,
    or raise a ticket on the UK ETS Registry Service Desk, so that they can investigate.</p>

<p>This is an automated email from the UK ETS Registry. Please do not reply.</p>
</body>
</html>