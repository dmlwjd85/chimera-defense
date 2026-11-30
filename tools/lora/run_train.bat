@echo off
rem 리코스 LoRA 학습(키메라 PixelLab 그림체). 노트북에서 한 번 실행. 쿨러 켜고, 전원 연결.
rem 1) C:\AI\lora\sd-scripts 가 없으면 받아서 설치 2) 학습 3) 결과를 ComfyUI\models\loras 로 복사
set ROOT=C:\AI\lora
set COMFY=C:\AI\ComfyUI_windows_portable\ComfyUI
set CKPT=%COMFY%\models\checkpoints\DreamShaperXL1.0Alpha2.safetensors
set DS=%~dp0..\..\art-src\lora_ds
if not exist %ROOT% mkdir %ROOT%
if not exist %ROOT%\sd-scripts (
  git clone --depth 1 -b sd3 https://github.com/kohya-ss/sd-scripts %ROOT%\sd-scripts || goto :err
  python -m venv %ROOT%\venv || goto :err
  call %ROOT%\venv\Scripts\activate
  pip install torch torchvision --index-url https://download.pytorch.org/whl/cu124 || goto :err
  pip install -r %ROOT%\sd-scripts\requirements.txt bitsandbytes xformers || goto :err
) else ( call %ROOT%\venv\Scripts\activate )
cd /d %ROOT%\sd-scripts
accelerate launch --num_cpu_threads_per_process 2 sdxl_train_network.py --config_file "%~dp0train_chmrpx.toml" ^
  --pretrained_model_name_or_path "%CKPT%" --train_data_dir "%DS%" --output_dir "%ROOT%\out" --logging_dir "%ROOT%\log" || goto :err
copy /y %ROOT%\out\chmrpx_v1.safetensors %COMFY%\models\loras\ && echo 끝: ComfyUI\models\loras\chmrpx_v1.safetensors
goto :eof
:err
echo 실패 - 위 오류를 Claude에게 보여 주세요
pause
