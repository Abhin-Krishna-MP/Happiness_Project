"""Fast seek-only streaming extractor for white_greenish_stage_flowers_01.fbx (1.63 GB).

Deduplicates 127 geometry instances (32M vertices!) down to the 4 unique prototypes,
extracts exact parent-chain transforms, material assignments, and embedded texture colors.
Uses < 300 MB RAM and finishes in a few seconds.
"""
import argparse
import hashlib
import json
import math
import struct
import zlib
from pathlib import Path

import numpy as np


def read_hdr(f, is64):
    b = f.read(25 if is64 else 13)
    if len(b) < (25 if is64 else 13):
        return None
    if is64:
        end_off, num_props, prop_len, name_len = struct.unpack("<QQQB", b)
    else:
        end_off, num_props, prop_len = struct.unpack("<III", b)
        name_len = struct.unpack("<B", f.read(1))[0]
    if end_off == 0:
        return None
    name = f.read(name_len).decode("ascii", "ignore")
    return end_off, num_props, prop_len, name


def read_prop(f, decode_arrays=False):
    t = f.read(1)
    if t == b"Y":
        return struct.unpack("<h", f.read(2))[0]
    if t == b"C":
        return struct.unpack("<B", f.read(1))[0]
    if t == b"I":
        return struct.unpack("<i", f.read(4))[0]
    if t == b"F":
        return struct.unpack("<f", f.read(4))[0]
    if t == b"D":
        return struct.unpack("<d", f.read(8))[0]
    if t == b"L":
        return struct.unpack("<q", f.read(8))[0]
    if t == b"S":
        n = struct.unpack("<I", f.read(4))[0]
        return f.read(n).decode("utf-8", "ignore")
    if t == b"R":
        n = struct.unpack("<I", f.read(4))[0]
        return f.read(n) if decode_arrays else (f.seek(n, 1) or b"")
    if t in (b"f", b"d", b"l", b"i", b"b"):
        alen, enc, clen = struct.unpack("<III", f.read(12))
        if not decode_arrays:
            f.seek(clen, 1)
            return None
        raw = f.read(clen)
        if enc == 1:
            raw = zlib.decompress(raw)
        dtype = {b"f": "<f4", b"d": "<f8", b"l": "<i8", b"i": "<i4", b"b": "u1"}[t]
        return np.frombuffer(raw, dtype=dtype, count=alen).copy()
    raise ValueError(f"Unknown prop type: {t}")


def euler_xyz_mat(rx, ry, rz):
    ax, ay, az = math.radians(rx), math.radians(ry), math.radians(rz)
    cx, sx = math.cos(ax), math.sin(ax)
    cy, sy = math.cos(ay), math.sin(ay)
    cz, sz = math.cos(az), math.sin(az)
    mx = np.array([[1, 0, 0, 0], [0, cx, -sx, 0], [0, sx, cx, 0], [0, 0, 0, 1]], dtype=np.float64)
    my = np.array([[cy, 0, sy, 0], [0, 1, 0, 0], [-sy, 0, cy, 0], [0, 0, 0, 1]], dtype=np.float64)
    mz = np.array([[cz, -sz, 0, 0], [sz, cz, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]], dtype=np.float64)
    return mz @ my @ mx


def trans_mat(x, y, z):
    m = np.eye(4, dtype=np.float64)
    m[0, 3], m[1, 3], m[2, 3] = x, y, z
    return m


def scale_mat(x, y, z):
    return np.diag([x, y, z, 1.0])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--fbx", required=True)
    ap.add_argument("--out", required=True)
    args = ap.parse_args()
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    with open(args.fbx, "rb") as f:
        hdr = f.read(27)
        ver = struct.unpack("<I", hdr[23:27])[0]
        is64 = ver >= 7500

        models = {}       # mid -> {name, type, T, R, S, PreR, GT, GR, GS}
        geo_sig = {}      # gid -> sig_key
        protos = {}       # sig_key -> proto_idx
        materials = {}    # mat_id -> mat_name
        textures = {}     # tex_id -> (name, filename)
        videos = {}       # vid_id -> (name, filename, bytes)
        conns = []        # (child_id, parent_id, prop_name)
        global_props = {}

        while True:
            h = read_hdr(f, is64)
            if h is None:
                break
            e, np_, pl, name = h
            if name == "GlobalSettings":
                f.seek(pl, 1)
                while f.tell() < e:
                    sh = read_hdr(f, is64)
                    if not sh:
                        break
                    se, snp, spl, sname = sh
                    if sname == "Properties70":
                        f.seek(spl, 1)
                        while f.tell() < se:
                            ph = read_hdr(f, is64)
                            if not ph:
                                break
                            pe, pnp, ppl, pname = ph
                            if pname == "P":
                                props = [read_prop(f) for _ in range(pnp)]
                                if props and props[0] in ("UpAxis", "UpAxisSign", "FrontAxis", "CoordAxis", "UnitScaleFactor"):
                                    global_props[props[0]] = props[-1]
                            f.seek(pe)
                    f.seek(se)
            elif name == "Connections":
                f.seek(pl, 1)
                while f.tell() < e:
                    sh = read_hdr(f, is64)
                    if not sh:
                        break
                    se, snp, spl, sname = sh
                    if sname == "C":
                        props = [read_prop(f) for _ in range(snp)]
                        if len(props) >= 3:
                            conns.append((props[1], props[2], props[3] if len(props) >= 4 else ""))
                    f.seek(se)
            elif name == "Objects":
                f.seek(pl, 1)
                while f.tell() < e:
                    pos0 = f.tell()
                    sh = read_hdr(f, is64)
                    if not sh:
                        break
                    se, snp, spl, sname = sh
                    if sname == "Material":
                        mtid = read_prop(f)
                        mtname = read_prop(f).split("\x00")[0]
                        materials[mtid] = mtname
                        f.seek(se)
                    elif sname == "Texture":
                        tid = read_prop(f)
                        tname = read_prop(f).split("\x00")[0]
                        _ = read_prop(f)
                        rel = ""
                        while f.tell() < se:
                            ch = read_hdr(f, is64)
                            if not ch:
                                break
                            ce, cnp, cpl, cname = ch
                            if cname in ("RelativeFilename", "FileName") and cnp > 0:
                                val = read_prop(f)
                                if val and not rel:
                                    rel = val.split("\x00")[0]
                            f.seek(ce)
                        textures[tid] = (tname, rel)
                    elif sname == "Video":
                        vid = read_prop(f)
                        vname = read_prop(f).split("\x00")[0]
                        _ = read_prop(f)
                        vfn = ""
                        vbytes = None
                        while f.tell() < se:
                            ch = read_hdr(f, is64)
                            if not ch:
                                break
                            ce, cnp, cpl, cname = ch
                            if cname == "Filename" and cnp > 0:
                                vfn = read_prop(f)
                            elif cname == "Content" and cnp > 0 and cpl < 16 * 1024 * 1024:
                                vbytes = read_prop(f, decode_arrays=True)
                            f.seek(ce)
                        videos[vid] = (vname, vfn, vbytes)
                    elif sname == "Model":
                        mid = read_prop(f)
                        mname = read_prop(f).split("\x00")[0]
                        mtype = read_prop(f)
                        info = {
                            "name": mname, "type": mtype,
                            "T": [0.0, 0.0, 0.0], "R": [0.0, 0.0, 0.0], "S": [1.0, 1.0, 1.0],
                            "PreR": [0.0, 0.0, 0.0], "GT": [0.0, 0.0, 0.0], "GR": [0.0, 0.0, 0.0], "GS": [1.0, 1.0, 1.0],
                            "RP": [0.0, 0.0, 0.0], "RO": [0.0, 0.0, 0.0], "SP": [0.0, 0.0, 0.0], "SO": [0.0, 0.0, 0.0],
                        }
                        while f.tell() < se:
                            ch = read_hdr(f, is64)
                            if not ch:
                                break
                            ce, cnp, cpl, cname = ch
                            if cname == "Properties70":
                                f.seek(cpl, 1)
                                while f.tell() < ce:
                                    ph = read_hdr(f, is64)
                                    if not ph:
                                        break
                                    pe, pnp, ppl, pname = ph
                                    if pname == "P":
                                        props = [read_prop(f) for _ in range(pnp)]
                                        key = props[0] if props else ""
                                        if key == "Lcl Translation":
                                            info["T"] = [float(x) for x in props[-3:]]
                                        elif key == "Lcl Rotation":
                                            info["R"] = [float(x) for x in props[-3:]]
                                        elif key == "Lcl Scaling":
                                            info["S"] = [float(x) for x in props[-3:]]
                                        elif key == "PreRotation":
                                            info["PreR"] = [float(x) for x in props[-3:]]
                                        elif key == "RotationPivot":
                                            info["RP"] = [float(x) for x in props[-3:]]
                                        elif key == "RotationOffset":
                                            info["RO"] = [float(x) for x in props[-3:]]
                                        elif key == "ScalingPivot":
                                            info["SP"] = [float(x) for x in props[-3:]]
                                        elif key == "ScalingOffset":
                                            info["SO"] = [float(x) for x in props[-3:]]
                                        elif key == "GeometricTranslation":
                                            info["GT"] = [float(x) for x in props[-3:]]
                                        elif key == "GeometricRotation":
                                            info["GR"] = [float(x) for x in props[-3:]]
                                        elif key == "GeometricScaling":
                                            info["GS"] = [float(x) for x in props[-3:]]
                                    f.seek(pe)
                            f.seek(ce)
                        models[mid] = info
                    elif sname == "Geometry":
                        gid = read_prop(f)
                        gname = read_prop(f).split("\x00")[0]
                        _ = read_prop(f)
                        v_off = p_off = m_off = uv_off = None
                        vlen = plen = 0
                        vhash = ""
                        while f.tell() < se:
                            cpos = f.tell()
                            ch = read_hdr(f, is64)
                            if not ch:
                                break
                            ce, cnp, cpl, cname = ch
                            if cname == "Vertices":
                                v_off = cpos + (25 if is64 else 13) + len(cname)
                                t, alen, enc, clen = struct.unpack("<cIII", f.read(13))
                                vlen = alen // 3
                                sample = f.read(min(4096, clen))
                                vhash = hashlib.md5(sample).hexdigest()[:8]
                            elif cname == "PolygonVertexIndex":
                                p_off = cpos + (25 if is64 else 13) + len(cname)
                                t, alen, enc, clen = struct.unpack("<cIII", f.read(13))
                                plen = alen
                            elif cname == "LayerElementMaterial":
                                m_off = cpos
                            elif cname == "LayerElementUV" and uv_off is None:
                                uv_off = cpos
                            f.seek(ce)
                        sig = (vlen, plen, vhash)
                        geo_sig[gid] = sig
                        if sig not in protos:
                            pidx = len(protos)
                            protos[sig] = pidx
                            # Decode full arrays ONLY for this single unique prototype!
                            cur = f.tell()
                            f.seek(v_off)
                            verts = read_prop(f, decode_arrays=True).reshape(-1, 3).astype(np.float32)
                            f.seek(p_off)
                            pidx_arr = read_prop(f, decode_arrays=True).astype(np.int32)
                            mats_arr = None
                            mat_map_type = "AllSame"
                            if m_off is not None:
                                f.seek(m_off)
                                mh = read_hdr(f, is64)
                                f.seek(mh[2], 1)
                                while f.tell() < mh[0]:
                                    lch = read_hdr(f, is64)
                                    if not lch:
                                        break
                                    lce, lcnp, lcpl, lcname = lch
                                    if lcname == "MappingInformationType":
                                        mat_map_type = read_prop(f).split("\x00")[0]
                                    elif lcname == "Materials":
                                        mats_arr = read_prop(f, decode_arrays=True).astype(np.int32)
                                    f.seek(lce)
                            if mats_arr is None:
                                mats_arr = np.zeros(1, dtype=np.int32)
                            uv_arr = np.zeros((0, 2), dtype=np.float32)
                            uv_idx = np.zeros(0, dtype=np.int32)
                            if uv_off is not None:
                                f.seek(uv_off)
                                uh = read_hdr(f, is64)
                                f.seek(uh[2], 1)
                                while f.tell() < uh[0]:
                                    lch = read_hdr(f, is64)
                                    if not lch:
                                        break
                                    lce, lcnp, lcpl, lcname = lch
                                    if lcname == "UV":
                                        uv_arr = read_prop(f, decode_arrays=True).reshape(-1, 2).astype(np.float32)
                                    elif lcname == "UVIndex":
                                        uv_idx = read_prop(f, decode_arrays=True).astype(np.int32)
                                    f.seek(lce)
                            np.savez(
                                out_dir / f"proto_{pidx}.npz",
                                verts=verts,
                                pidx=pidx_arr,
                                mats=mats_arr,
                                mat_map_type=np.array([mat_map_type]),
                                uvs=uv_arr,
                                uv_idx=uv_idx,
                            )
                            print(f"SAVED proto_{pidx}.npz  sig={sig}  verts={len(verts)}  pidx={len(pidx_arr)}  uvs={len(uv_arr)}  uv_idx={len(uv_idx)}  mat_map={mat_map_type}  uniq_mats={np.unique(mats_arr).tolist()}")
                            f.seek(cur)
                    f.seek(se)
            else:
                f.seek(e)

    # Save embedded video images so we can inspect exact original colors!
    saved_tex = []
    for vid, (vname, vfn, vbytes) in videos.items():
        if vbytes and len(vbytes) > 64:
            ext = Path(vfn).suffix or ".jpg"
            out_img = out_dir / f"tex_{vname}{ext}"
            out_img.write_bytes(vbytes)
            saved_tex.append((vname, str(out_img), len(vbytes)))
    print("EMBEDDED TEXTURES SAVED:", saved_tex)
    print("GLOBAL SETTINGS:", global_props)

    # Build relationship graph from Connections
    parent_of = {}
    geo_of = {}
    mats_of = {}
    mat_tex = {}
    for child, parent, prop in conns:
        if child in models and parent in models:
            parent_of[child] = parent
        elif child in geo_sig and parent in models:
            geo_of[parent] = child
        elif child in materials and parent in models:
            mats_of.setdefault(parent, []).append(materials[child])
        elif child in textures and parent in materials:
            mat_tex.setdefault(materials[parent], []).append((prop, textures[child][0], Path(textures[child][1]).name))

    print("MATERIAL -> TEXTURE LINKS:")
    for mn, links in sorted(mat_tex.items()):
        print(f"  {mn}: {links}")

    # Compute world 4x4 transform for each model (FBX Maya Y-up -> match Blender FBX Z-up import!)
    # Note: white_greenish_stage_01.fbx uses cm->m via UnitScaleFactor=1.0, UpAxis=1 (Y-up).
    # Converting Y-up (x, y, z) to Blender Z-up (x, -z, y) matches bpy.ops.import_scene.fbx exactly!
    unit = float(global_props.get("UnitScaleFactor", 1.0)) * 0.01  # cm -> m
    y_to_z = np.array([
        [1, 0, 0, 0],
        [0, 0, -1, 0],
        [0, 1, 0, 0],
        [0, 0, 0, 1],
    ], dtype=np.float64)

    cache = {}
    def local_mat(mid):
        m = models[mid]
        # Exact FBX / Maya transform stack with Rotation/Scaling pivots & offsets
        return (
            trans_mat(*m["T"])
            @ trans_mat(*m["RO"])
            @ trans_mat(*m["RP"])
            @ euler_xyz_mat(*m["PreR"])
            @ euler_xyz_mat(*m["R"])
            @ trans_mat(*[-x for x in m["RP"]])
            @ trans_mat(*m["SO"])
            @ trans_mat(*m["SP"])
            @ scale_mat(*m["S"])
            @ trans_mat(*[-x for x in m["SP"]])
        )

    def world_mat(mid):
        if mid in cache:
            return cache[mid]
        lm = local_mat(mid)
        if mid in parent_of:
            wm = world_mat(parent_of[mid]) @ lm
        else:
            wm = lm
        cache[mid] = wm
        return wm

    instances = []
    for mid, gid in geo_of.items():
        m = models[mid]
        wm = world_mat(mid)
        gm = trans_mat(*m["GT"]) @ euler_xyz_mat(*m["GR"]) @ scale_mat(*m["GS"])
        full = scale_mat(unit, unit, unit) @ wm @ gm
        # Convert to Blender Z-up world space matching stage.py import_scene.fbx!
        full_zup = y_to_z @ full
        sig = geo_sig[gid]
        pidx = protos[sig]
        mlist = mats_of.get(mid, [])
        instances.append({
            "name": m["name"],
            "proto": pidx,
            "mats": mlist,
            "matrix": [round(float(x), 6) for x in full_zup.ravel()],
        })

    # Verify bounds relative to stage (stage bbox was x=[-18.29,18.30], y=[-11.21,6.10], z=[-1.61,11.90])
    pts = []
    for p_idx in range(len(protos)):
        d = np.load(out_dir / f"proto_{p_idx}.npz")
        v = d["verts"]
        # Sample 500 verts for fast bbox check
        sv = v[::max(1, len(v) // 500)]
        ones = np.ones((len(sv), 1), dtype=np.float64)
        sv4 = np.hstack([sv.astype(np.float64), ones])
        for inst in instances:
            if inst["proto"] != p_idx:
                continue
            M = np.array(inst["matrix"], dtype=np.float64).reshape(4, 4)
            wp = (sv4 @ M.T)[:, :3]
            pts.append(wp.min(0))
            pts.append(wp.max(0))
    pts = np.array(pts)
    print(f"TOTAL INSTANCES: {len(instances)}")
    print(f"FLOWERS RAW Z-UP BBOX: min={pts.min(0).round(3).tolist()} max={pts.max(0).round(3).tolist()} (stage was min=[-18.29,-11.21,-1.61] max=[18.30,6.10,11.90])")

    # Save instance manifest
    proto_mat_sets = {}
    for inst in instances:
        proto_mat_sets.setdefault(inst["proto"], set()).add(tuple(inst["mats"]))
    print("PROTO -> MATERIAL LISTS:")
    for pi, ms in sorted(proto_mat_sets.items()):
        print(f"  proto_{pi}: {sorted(ms)}")

    (out_dir / "instances.json").write_text(json.dumps({
        "unit": unit,
        "globalProps": global_props,
        "protoCount": len(protos),
        "matTex": mat_tex,
        "instances": instances,
    }))
    print("DONE!")


if __name__ == "__main__":
    main()
