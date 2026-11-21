import cv2
import av
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont

def main():
    input_video_path = 'demo_video.mp4'
    output_video_path = 'client/public/demo_video.mp4'

    cap = cv2.VideoCapture(input_video_path)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    
    # Ensure even dimensions for yuv420p
    out_w = width if width % 2 == 0 else width + 1
    out_h = height if height % 2 == 0 else height + 1

    print(f"Processing '{input_video_path}' ({total_frames} frames, {width}x{height} -> {out_w}x{out_h} at {fps:.1f} fps)...")

    # Load fonts
    try:
        font_badge = ImageFont.truetype(r'C:\Windows\Fonts\segoeui.ttf', 15)
        font_title = ImageFont.truetype(r'C:\Windows\Fonts\segoeuib.ttf', 19)
        font_sub = ImageFont.truetype(r'C:\Windows\Fonts\segoeui.ttf', 13)
    except Exception:
        font_badge = font_title = font_sub = ImageFont.load_default()

    # PyAV setup for crisp H.264
    container = av.open(output_video_path, mode='w')
    stream = container.add_stream('libx264', rate=int(fps))
    stream.width = out_w
    stream.height = out_h
    stream.pix_fmt = 'yuv420p'
    stream.options = {'crf': '22', 'preset': 'medium'}

    frame_idx = 0
    while cap.isOpened():
        ret, cv_frame = cap.read()
        if not ret:
            break

        # Resize if width or height was odd
        if cv_frame.shape[1] != out_w or cv_frame.shape[0] != out_h:
            cv_frame = cv2.resize(cv_frame, (out_w, out_h))

        rgb = cv2.cvtColor(cv_frame, cv2.COLOR_BGR2RGB)
        img = Image.fromarray(rgb)
        overlay = Image.new('RGBA', img.size, (0, 0, 0, 0))
        draw = ImageDraw.Draw(overlay)

        # Timeline phase rules:
        # Phase 1: 0 - 170 (Landing page) -> Banner at TOP
        # Phase 2: 171 - 290 (Dashboard 0 monitors) -> Banner at BOTTOM, arrow to Add Site
        # Phase 3: 291 - 655 (Modal open, typing URL) -> Banner at BOTTOM
        # Phase 4: 656 - 775 (Site created, Online badge) -> Banner at BOTTOM, highlight Online
        # Phase 5: 776 - 979 (Ping now, 77ms latency) -> Banner at BOTTOM, highlight Ping now

        is_top = False
        target_pt = None
        pulse_r = int(14 + 6 * abs(np.sin(frame_idx * 0.15)))

        if frame_idx < 170:
            is_top = True
            badge = "STEP 1"
            title = "Open Sleepnot & Go to Dashboard"
            sub = "Free keep-alive monitoring engine for your deployed cloud apps"
            if 60 <= frame_idx <= 140:
                target_pt = (960, 785)
        elif frame_idx < 290:
            is_top = False
            badge = "STEP 2"
            title = 'Click "+ Add site"'
            sub = "Prevent sleeping on Render, Koyeb, Railway, or Fly.io with automated pings"
            target_pt = (1690, 190)
        elif frame_idx < 656:
            is_top = False
            badge = "STEP 3"
            title = "Paste Your App URL (Zero Code Needed!)"
            sub = "Enter site name, live URL & pick interval (5m, 10m, 14m) — Sleepnot auto-verifies on click!"
            if frame_idx > 600:
                target_pt = (1240, 865) # Add site button inside modal
        elif frame_idx < 775:
            is_top = False
            badge = "✓ AUTO-VERIFIED"
            title = "Site Verified & Active Instantly!"
            sub = "Sleepnot tested your URL in the background. Automated keep-alive is now running!"
            target_pt = (308, 345) # ● Online badge
        else:
            is_top = False
            badge = "LIVE TELEMETRY"
            title = "Test Instant Ping & Real-Time Telemetry"
            sub = "Status: 200 OK • Latency: 77ms • Eliminates 50-second cold starts for your users!"
            if frame_idx < 860:
                target_pt = (170, 752) # Ping now button

        # Draw banner
        bw, bh = 760, 68
        bx = (out_w - bw) // 2
        by = 22 if is_top else (out_h - bh - 16)

        # Drop shadow
        draw.rounded_rectangle([bx - 3, by + 3, bx + bw + 3, by + bh + 6], radius=16, fill=(0, 0, 0, 70))
        # Container
        draw.rounded_rectangle([bx, by, bx + bw, by + bh], radius=14, fill=(15, 23, 42, 238), outline=(16, 185, 129, 210), width=2)

        # Pill badge
        badge_text_len = int(draw.textlength(badge, font=font_badge))
        pw = badge_text_len + 22
        pill_color = (16, 185, 129, 255)
        draw.rounded_rectangle([bx + 16, by + 11, bx + 16 + pw, by + 35], radius=11, fill=pill_color)
        draw.text((bx + 27, by + 13), badge, font=font_badge, fill=(255, 255, 255, 255))

        # Title & Sub
        draw.text((bx + 24 + pw + 10, by + 11), title, font=font_title, fill=(255, 255, 255, 255))
        draw.text((bx + 20, by + 41), sub, font=font_sub, fill=(203, 213, 225, 255))

        # Optional pulsating pointer ring
        if target_pt:
            tx, ty = target_pt
            draw.ellipse([tx - pulse_r - 8, ty - pulse_r - 8, tx + pulse_r + 8, ty + pulse_r + 8], outline=(16, 185, 129, 140), width=2)
            draw.ellipse([tx - pulse_r, ty - pulse_r, tx + pulse_r, ty + pulse_r], outline=(16, 185, 129, 230), width=3)
            draw.ellipse([tx - 5, ty - 5, tx + 5, ty + 5], fill=(16, 185, 129, 255))

        # Composite & Encode
        final_pil = Image.alpha_composite(img.convert('RGBA'), overlay)
        final_rgb = np.array(final_pil.convert('RGB'))
        frame_av = av.VideoFrame.from_ndarray(final_rgb, format='rgb24')

        for packet in stream.encode(frame_av):
            container.mux(packet)

        frame_idx += 1
        if frame_idx % 150 == 0:
            print(f"Progress: {frame_idx}/{total_frames} frames ({(frame_idx/total_frames)*100:.1f}%)")

    # Flush encoder
    for packet in stream.encode():
        container.mux(packet)
    container.close()
    cap.release()

    final_size = os.path.getsize(output_video_path) / (1024 * 1024)
    print(f"SUCCESS: Generated '{output_video_path}' ({final_size:.2f} MB, {frame_idx} frames).")

if __name__ == '__main__':
    main()
