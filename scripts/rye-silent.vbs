Set WshShell = CreateObject("WScript.Shell")
Set FSO = CreateObject("Scripting.FileSystemObject")
ScriptDir = FSO.GetParentFolderName(WScript.ScriptFullName)
RootDir = FSO.GetParentFolderName(ScriptDir)
NodeExe = "C:\Program Files\nodejs\node.exe"
If Not FSO.FileExists(NodeExe) Then NodeExe = "node"
WshShell.CurrentDirectory = RootDir
WshShell.Run """" & NodeExe & """ """ & ScriptDir & "\rye-daemon.js""", 0, False
