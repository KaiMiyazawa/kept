import json, os, torch
from diffusers import ZImagePipeline
os.makedirs("outputs", exist_ok=True)
jobs = [(j, s) for j in json.load(open("jobs.json")) for s in j["seeds"]]
jobs = [(j, s) for j, s in jobs if not os.path.exists(f"outputs/{j['id']}-{s}.png")]
if jobs:
    p = ZImagePipeline.from_pretrained("Tongyi-MAI/Z-Image-Turbo", torch_dtype=torch.bfloat16)
    p.enable_model_cpu_offload()
    for j, s in jobs:
        im = p(prompt=j["prompt"], width=j["w"], height=j["h"], num_inference_steps=9, guidance_scale=0.0,
               generator=torch.Generator("cpu").manual_seed(s)).images[0]
        t = f"outputs/{j['id']}-{s}.tmp.png"; im.save(t); os.replace(t, t.replace(".tmp", "")); print(j["id"], s, flush=True)
print("done")
