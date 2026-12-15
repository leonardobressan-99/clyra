import sys
p=sys.argv[1]; t=open(p).read()
old="window.clyra = { get state() { return S; }, reset: () => { S = demoState(); render(); } };"
assert t.count(old)==1
t=t.replace(old, old+"\nwindow.__t = { S: () => S, setS: (x) => { S = x; }, demoState, render, go, showModal, openConnect, openGenerate, openLlm, confirmDialog, playInput };")
open(p,'w').write(t)
