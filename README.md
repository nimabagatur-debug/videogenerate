# Image studio update
Replace the project files in your existing Vercel repository. Keep both environment variables. Open / for images and /video.html for the original video tool. The Cosmos 404 remains unresolved. Test one model at a time. An NVIDIA API reference does not guarantee access. The following instructions concern the original video feature.

# Frame for Vercel
1. Extract and upload the contents to a new GitHub repository. Keep index.html, api/, package.json and vercel.json together at the root.
2. In Vercel select Add New → Project and import the repository. Select Other. Leave build command empty and output directory at the project root.
3. Before deploying set NVIDIA_API_KEY to your private NVIDIA key and STUDIO_PASSWORD to a separate randomly generated password of at least 20 ASCII letters and digits. Never commit either value. Redeploy after changes.
4. Deploy and open the HTTPS URL on your phone or computer. Enter only the studio password in the page. The interface is public, generation is password protected. Keep the password private. Consider firewall rate limits before sharing.
5. Choose an image, enter a motion prompt and try 480p for 2 seconds. Save the MP4 before changing shots.

Uses NVIDIA Cosmos 3 Nano image2video, not Wan Animate. Check access at https://build.nvidia.com/nvidia/cosmos3-nano . Rendering sends the cropped JPEG and prompt through Vercel to NVIDIA. No database or permanent clip storage. Requests time out after 285 seconds and the provider may continue processing. Provider quotas and hosting limits apply. No free generation guaranteed.
