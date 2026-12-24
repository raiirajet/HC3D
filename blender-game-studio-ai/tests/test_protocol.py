import unittest
import json
import os
import io
from unittest.mock import patch
from game_studio_ai.commands import validate, PRESETS
from game_studio_ai.agent import AgentInbox
from game_studio_ai.providers import request_plan

def raw(*commands):
    return json.dumps({"version":1,"commands":list(commands)})

def primitive(**kwargs):
    return {"op":"primitive","id":"a","shape":"cube",**kwargs}

class ProtocolTests(unittest.TestCase):
    def test_presets(self):
        for preset in PRESETS:
            validate(raw({"op":"generate","id":"x","preset":preset,"seed":42}))
    def test_valid_pipeline(self):
        validate(raw(primitive(),{"op":"transform","id":"a","rotation":[0,90,0]},{"op":"lod","id":"a","ratio":.5},{"op":"collision","id":"a"}))
    def test_rejects_unsafe(self):
        cases=[raw({"op":"exec","id":"a","code":"import os"}),
               raw(primitive(path="/tmp/a")),raw(primitive(scale=[1,0,1])),
               raw(primitive(position=[1,2,float("nan")])),raw(primitive(id="../file")),
               raw(primitive(),primitive()),raw({"op":"material","id":"existing","material":"iron"}),
               raw(primitive(),{"op":"lod","id":"a","ratio":True}),
               raw(*[primitive(id=f"x{i}") for i in range(33)]),
               '{"version":1,"version":1,"commands":[]}',"["*2000,
               raw(primitive(material={})),raw(primitive(op=[])),
               raw(primitive())+" "*65536]
        for item in cases:
            with self.subTest(item=item[:100]),self.assertRaises(ValueError): validate(item)
    def test_agent(self):
        inbox=AgentInbox()
        with self.assertRaises(PermissionError): inbox.submit("x",raw(primitive()))
        token=inbox.enable()
        with self.assertRaises(PermissionError): inbox.submit("wrong",raw(primitive()))
        with self.assertRaises(ValueError): inbox.submit(token,"bad")
        inbox.submit(token,raw(primitive()))
        with self.assertRaises(RuntimeError): inbox.submit(token,raw(primitive()))
        self.assertEqual(inbox.take(),raw(primitive()))
        self.assertIsNone(inbox.take())
        inbox.disable()
        with self.assertRaises(PermissionError): inbox.take()

class ProviderTests(unittest.TestCase):
    def test_all_mocked(self):
        plan=raw(primitive())
        responses={"OPENAI":{"choices":[{"message":{"content":plan}}]},
            "CUSTOM":{"choices":[{"message":{"content":plan}}]},
            "CLAUDE":{"content":[{"text":plan}]},
            "GEMINI":{"candidates":[{"content":{"parts":[{"text":plan}]}}]},
            "OLLAMA":{"message":{"content":plan}}}
        with patch.dict(os.environ,{"OPENAI_API_KEY":"test","ANTHROPIC_API_KEY":"test","GEMINI_API_KEY":"test","GAME_STUDIO_API_KEY":"test"}):
            for provider,response in responses.items():
                def transport(req,timeout):
                    self.assertEqual(req.get_method(),"POST")
                    self.assertIn(b"fantasy",req.data)
                    self.assertEqual(timeout,45)
                    return io.BytesIO(json.dumps(response).encode())
                self.assertEqual(request_plan(provider,"model","generate a tower","https://example.com/v1/chat/completions",transport),plan)
    def test_bad_endpoint(self):
        with self.assertRaises(ValueError): request_plan("CUSTOM","a","b","http://example.com")
    def test_missing_key(self):
        with patch.dict(os.environ,{},clear=True):
            with self.assertRaises(ValueError): request_plan("OPENAI","a","b")
    def test_invalid_response(self):
        def transport(req,timeout):
            return io.BytesIO(b'{"message":{"content":"not JSON"}}')
        with self.assertRaises(ValueError): request_plan("OLLAMA","a","b",transport=transport)

if __name__=="__main__": unittest.main()
