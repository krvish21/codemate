import os

def merge_files(input_dir, output_file, encoding="utf-8"):
    input_dir = os.path.abspath(input_dir)

    with open(output_file, "w", encoding=encoding) as outfile:
        for root, _, files in os.walk(input_dir):
            for file in files:
                file_path = os.path.join(root, file)

                # Skip the output file if it's inside the same directory
                if os.path.abspath(file_path) == os.path.abspath(output_file):
                    continue

                rel_path = os.path.relpath(file_path, input_dir)

                try:
                    with open(file_path, "r", encoding=encoding) as infile:
                        content = infile.read()
                except Exception as e:
                    content = f"[Error reading file: {e}]"

                outfile.write(f"\n{'='*80}\n")
                outfile.write(f"FILE: {rel_path}\n")
                outfile.write(f"{'='*80}\n\n")
                outfile.write(content)
                outfile.write("\n")

if __name__ == "__main__":
    input_directory = "./src/"
    output_txt_file = "merged_output.txt"

    merge_files(input_directory, output_txt_file)