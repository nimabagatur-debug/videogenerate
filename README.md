# Frame Studio 3 | Vercel update

Revoke any exposed provider key immediately. Replace NVIDIA_API_KEY with a new private key in Vercel. Rotate STUDIO_PASSWORD to a unique random password of at least 20 ASCII characters. Never put a private key in the project or the studio password field.

Upload all extracted files together to the existing project root. Include style.css, diagnostics.js, cosmos.js and the api folder. Keep the Other preset with no build command. Redeploy after the environment variables change.

## Cosmos and diagnostics

Select Cosmos · 4 modes. Enter the studio password again. Start with Text → Image and the Gobi example at 480. Each generation sends one request. Text → Video uses a prompt. Image → Video takes an image up to 25 MB, converted to JPEG with a maximum long edge of 1280 px. Video → Video uses the beginning or end of a short MP4 up to 3 MB. This is ordinary video conditioning. Duration approximates (24 × seconds + 1) frames at 24 fps. Download before leaving. Cosmos results are separate from the local FLUX gallery. No upload or result is saved by this app on a server.

Expand API diagnostics under the preview on either page for the latest 12 calls on that page. Copy report copies the status, action, timing, short failure explanation and provider request ID when available. Reload to reset. Elapsed time measures the app request to response headers. A successful HTTP code alone cannot guarantee playback. Never share secrets when reporting errors.

- App 401 means the studio password failed. App 503 without a provider code usually means missing environment variables.
- App 502 with NVIDIA 401 or 403 indicates a provider authentication or permission issue. Check NVIDIA_API_KEY and model access.
- NVIDIA 404 means the route was unavailable for that call. Save its request ID and check NVIDIA support. A working FLUX key does not establish Cosmos access.
- NVIDIA 429 means wait before retrying. A timeout or 202 may leave a request outstanding. Review usage before resubmitting.
- A 200 without a playable MP4 can be a VP9 compatibility issue. Save and open in a compatible player.

NVIDIA reference https://build.nvidia.com/nvidia/cosmos3-nano/modelcard

# Frame Film Studio

Extract and copy all contents into the root of your existing GitHub project, including api/ and studio.js. Commit to the branch used by Vercel. Use the Other preset with no build command. Redeploy if your project does not deploy automatically. Keep the existing production URL to retain browser history between versions.

Keep NVIDIA_API_KEY and STUDIO_PASSWORD server-side in Vercel. Choose a new random private studio password of at least 20 ASCII characters, especially if the previous one was shared in chat. Redeploy after changing environment variables. Leave FAL_KEY unset for NVIDIA-only use. Never enter an API key in the website. The page is public and generation requires the password. Use Vercel access controls or rate limits before sharing.

## First shot
1. Enter the studio password. Keep FLUX 3, Square, one image, no reference and blank sampling options. Use a short prompt and generate.
2. Save the image. Try Gobi example for a wide shot with character notes. Use as reference locks FLUX 3 until removed. References are resized to at most 1280 pixels and converted to JPEG. Check identity manually. Only send images you can share with the selected provider.
3. For variations use 2–4 sequential calls. Each consumes quota. Blank seed uses provider defaults. An explicit seed increments per image. Reuse restores the combined prompt and sampling controls. Attach any reference again. Results can vary with model versions. Clear optional controls if rejected.
4. Enhance calls NVIDIA chat. Set PROMPT_MODEL to another supported NVIDIA chat model ID if needed. Undo restores the prompt. Additional models, reference input and sampling controls depend on NVIDIA access and schema. No automatic paid fallback.
5. This browser retains up to 30 generated images with prompts in IndexedDB. Anyone using this browser profile can view them. Download important work. Clearing site data removes history. The reference upload and password are not saved by the app.

## Optional video
Wan uses fal.ai separately. Review charges at https://fal.ai/models/fal-ai/wan/v2.2-a14b/image-to-video . Add FAL_KEY from https://fal.ai/dashboard/keys to Vercel only if you want paid video. Redeploy. Choose Animate or upload a frame on Wan video, enter motion instructions, check authorization and submit once. Check existing job resumes polling without submitting again. Only the last pending ID is saved locally. Download videos immediately. If a request fails, check fal history before resubmitting. Closing the browser does not cancel a paid job.
Cosmos opens the four-mode workspace at video.html. NVIDIA previously returned HTTP 404 for this endpoint. This update does not change NVIDIA availability.
